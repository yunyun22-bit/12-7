const DELETE_PAGE_SIZE = 400;

async function atFirestorePath(path, stage, operation) {
  try {
    return await operation();
  } catch (error) {
    if (error && typeof error === 'object') {
      error.firebasePath ||= path;
      error.firebaseStage ||= stage;
    }
    throw error;
  }
}

/** Remove account-owned Firestore records in bounded, retryable steps. */
export async function deleteUserFirestoreData(uid, { db, sdk }) {
  const {
    arrayRemove, collection, deleteDoc, doc, getDocs, limit, query,
    serverTimestamp, startAfter, updateDoc, where, writeBatch
  } = sdk;

  function pageQuery(base, clauses, cursor) {
    return query(base, ...clauses, ...(cursor ? [startAfter(cursor)] : []), limit(DELETE_PAGE_SIZE));
  }

  async function eachPage(base, clauses, stage, visit) {
    let cursor = null;
    while (true) {
      const snapshot = await atFirestorePath(base.path, `${stage}（讀取）`, () => getDocs(pageQuery(base, clauses, cursor)));
      if (!snapshot.docs.length) return;
      cursor = snapshot.docs.at(-1);
      await visit(snapshot.docs);
      if (snapshot.docs.length < DELETE_PAGE_SIZE) return;
    }
  }

  async function deleteDocuments(documents, path, stage) {
    for (let offset = 0; offset < documents.length; offset += DELETE_PAGE_SIZE) {
      const batch = writeBatch(db);
      const page = documents.slice(offset, offset + DELETE_PAGE_SIZE);
      page.forEach((item) => batch.delete(item.ref));
      await atFirestorePath(page[0]?.ref.path || path, stage, () => batch.commit());
    }
  }

  async function deleteMatchingDocuments(base, clauses, stage) {
    await eachPage(base, clauses, stage, (documents) => deleteDocuments(documents, base.path, `${stage}（批次刪除）`));
  }

  async function deleteGroupMessages(groupId, ownerOnly = true) {
    const messages = collection(db, 'groups', groupId, 'messages');
    const clauses = ownerOnly ? [where('senderUid', '==', uid)] : [];
    await deleteMatchingDocuments(messages, clauses, '刪除揪團訊息');
  }

  await deleteMatchingDocuments(collection(db, 'invitations'), [where('fromUid', '==', uid)], '刪除送出的邀請');
  await deleteMatchingDocuments(collection(db, 'invitations'), [where('toUid', '==', uid)], '刪除收到的邀請');

  const chats = collection(db, 'chats');
  await eachPage(chats, [where('participants', 'array-contains', uid)], '清理一對一聊天', async (chatDocs) => {
    for (const chat of chatDocs) {
      await deleteMatchingDocuments(collection(db, 'chats', chat.id, 'messages'), [where('senderUid', '==', uid)], '刪除本人訊息');
      await atFirestorePath(chat.ref.path, '刪除聊天索引', () => deleteDoc(chat.ref));
    }
  });

  const groups = collection(db, 'groups');
  await eachPage(groups, [where('hostUid', '==', uid)], '清理本人發起的揪團', async (groupDocs) => {
    for (const group of groupDocs) {
      await deleteGroupMessages(group.id, false);
      await atFirestorePath(group.ref.path, '刪除本人發起的揪團', () => deleteDoc(group.ref));
    }
  });

  const processedGroups = new Set();
  for (const field of ['participantUids','waitlistUids','pendingUids','availabilityUids']) {
    await eachPage(groups, [where(field, 'array-contains', uid)], `退出揪團（${field}）`, async (groupDocs) => {
      for (const group of groupDocs) {
        if (processedGroups.has(group.id)) continue;
        processedGroups.add(group.id);
        const data = group.data();
        if (data.hostUid === uid) continue;
        await deleteGroupMessages(group.id, true);
        await atFirestorePath(group.ref.path, '從揪團移除本人', () => updateDoc(group.ref, {
          participantUids: arrayRemove(uid),
          waitlistUids: arrayRemove(uid),
          pendingUids: arrayRemove(uid),
          availabilityUids: arrayRemove(uid),
          updatedAt: serverTimestamp()
        }));
      }
    });
  }

  for (const [name, ref] of [
    ['封鎖清單', doc(db, 'blocks', uid)],
    ['好友資料', doc(db, 'friendProfiles', uid)],
    ['公開個人資料', doc(db, 'publicProfiles', uid)],
    ['私人個人資料', doc(db, 'users', uid)]
  ]) {
    await atFirestorePath(ref.path, `刪除${name}`, () => deleteDoc(ref));
  }
}
