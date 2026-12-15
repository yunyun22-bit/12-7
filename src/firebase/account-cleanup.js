const DELETE_PAGE_SIZE = 400;

/** Remove account-owned Firestore records without an unbounded result scan. */
export async function deleteUserFirestoreData(uid, { db, sdk }) {
  const {
    arrayRemove, collection, deleteDoc, doc, getDocs, limit, query,
    serverTimestamp, startAfter, updateDoc, where, writeBatch
  } = sdk;

  function pageQuery(base, clauses, cursor) {
    return query(base, ...clauses, ...(cursor ? [startAfter(cursor)] : []), limit(DELETE_PAGE_SIZE));
  }

  async function eachPage(makeQuery, visit) {
    let cursor = null;
    while (true) {
      const snapshot = await getDocs(makeQuery(cursor));
      if (!snapshot.docs.length) return;
      cursor = snapshot.docs.at(-1);
      await visit(snapshot.docs);
      if (snapshot.docs.length < DELETE_PAGE_SIZE) return;
    }
  }

  async function deleteDocuments(documents) {
    for (let offset = 0; offset < documents.length; offset += DELETE_PAGE_SIZE) {
      const batch = writeBatch(db);
      documents.slice(offset, offset + DELETE_PAGE_SIZE).forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }
  }

  async function deleteMatchingDocuments(base, clauses) {
    await eachPage((cursor) => pageQuery(base, clauses, cursor), deleteDocuments);
  }

  async function deleteGroupMessages(groupId, ownerOnly = true) {
    const messages = collection(db, 'groups', groupId, 'messages');
    const clauses = ownerOnly ? [where('senderUid', '==', uid)] : [];
    await deleteMatchingDocuments(messages, clauses);
  }

  await deleteMatchingDocuments(collection(db, 'invitations'), [where('fromUid', '==', uid)]);
  await deleteMatchingDocuments(collection(db, 'invitations'), [where('toUid', '==', uid)]);

  await eachPage(
    (cursor) => pageQuery(collection(db, 'chats'), [where('participants', 'array-contains', uid)], cursor),
    async (chats) => {
      for (const chat of chats) {
        await deleteMatchingDocuments(collection(db, 'chats', chat.id, 'messages'), [where('senderUid', '==', uid)]);
        await deleteDoc(chat.ref);
      }
    }
  );

  await eachPage(
    (cursor) => pageQuery(collection(db, 'groups'), [where('hostUid', '==', uid)], cursor),
    async (groups) => {
      for (const group of groups) {
        await deleteGroupMessages(group.id, false);
        await deleteDoc(group.ref);
      }
    }
  );

  const processedGroups = new Set();
  for (const field of ['participantUids', 'waitlistUids', 'pendingUids', 'availabilityUids']) {
    await eachPage(
      (cursor) => pageQuery(collection(db, 'groups'), [where(field, 'array-contains', uid)], cursor),
      async (groups) => {
        for (const group of groups) {
          if (processedGroups.has(group.id)) continue;
          processedGroups.add(group.id);
          const data = group.data();
          if (data.hostUid === uid) continue;
          await deleteGroupMessages(group.id, true);
          await updateDoc(group.ref, {
            participantUids: arrayRemove(uid),
            waitlistUids: arrayRemove(uid),
            pendingUids: arrayRemove(uid),
            availabilityUids: arrayRemove(uid),
            updatedAt: serverTimestamp()
          });
        }
      }
    );
  }

  await Promise.all([
    deleteDoc(doc(db, 'blocks', uid)),
    deleteDoc(doc(db, 'friendProfiles', uid)),
    deleteDoc(doc(db, 'publicProfiles', uid)),
    deleteDoc(doc(db, 'users', uid))
  ]);
}
