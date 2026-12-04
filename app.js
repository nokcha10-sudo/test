(() => {
  const STORAGE_KEY = "my_mailbox_v2";

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  const DEFAULT_ASSISTANTS = () => [
    { id: "p-pickle", emoji: "🥒", name: "피클", kind: "AI" },
    { id: "p-cue", emoji: "🧭", name: "Cue", kind: "AI" },
    { id: "p-vooy", emoji: "🫧", name: "Vooy", kind: "AI" },
    { id: "p-keyring", emoji: "🔑", name: "키링", kind: "AI" },
    { id: "p-instinct", emoji: "⚡", name: "Instinct", kind: "AI" }
  ];

  const defaultData = () => {
    const now = Date.now();
    const room1Id = "room-welcome";
    const room2Id = "room-ideas";
    return {
      theme: "paper",
      fontSize: "normal",
      activeRoomId: room1Id,
      rooms: [
        {
          id: room1Id,
          icon: "📬",
          name: "AI 비서 5종 우편함",
          retention: "무기한",
          participants: DEFAULT_ASSISTANTS(),
          posts: [
            {
              id: uid(),
              author: "나",
              emoji: "✍️",
              text: "@다들 이번 주말에 비가 온다는데 실내에서 가볍게 할 만한 거 있을까?",
              image: null,
              createdAt: now - 3600 * 1000,
              replies: [
                {
                  id: uid(),
                  authorId: "p-pickle",
                  author: "피클",
                  emoji: "🥒",
                  kind: "AI",
                  text: "비 오는 날엔 따뜻한 차 마시면서 밀린 책 읽거나, 가까운 전시회 다녀오는 것도 좋아요!",
                  createdAt: now - 3000 * 1000
                }
              ]
            }
          ]
        },
        {
          id: room2Id,
          icon: "💡",
          name: "비교 질문 & 메모",
          retention: "무기한",
          participants: DEFAULT_ASSISTANTS(),
          posts: []
        }
      ]
    };
  };

  let state = loadState();
  let pendingImage = null;
  let editingRoomId = null;
  let replyingPostId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.rooms) || parsed.rooms.length === 0) {
        return defaultData();
      }
      return parsed;
    } catch {
      return defaultData();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      alert("저장 공간이 부족합니다. 오래된 사진 글을 정리하거나 내보내기 후 초기화해 주세요.");
    }
  }

  function getActiveRoom() {
    return state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${m}/${day} ${hh}:${mm}`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderRichText(str) {
    const escaped = escapeHtml(str);
    return escaped.replace(/(@[가-힣a-zA-Z0-9_-]+)/g, '<span class="mention">$1</span>');
  }

  // Elements
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  const roomListEl = document.getElementById("room-list");
  const feedEl = document.getElementById("feed");
  const searchInput = document.getElementById("search-input");
  const postCountBadge = document.getElementById("post-count-badge");
  const currentRoomIcon = document.getElementById("current-room-icon");
  const currentRoomTitle = document.getElementById("current-room-title");
  const currentRoomMeta = document.getElementById("current-room-meta");
  const mentionChipsEl = document.getElementById("mention-chips");
  const composerForm = document.getElementById("composer");
  const composerText = document.getElementById("composer-text");
  const composerImageInput = document.getElementById("composer-image");
  const composerPreview = document.getElementById("composer-preview");

  // Modals
  const roomModal = document.getElementById("room-modal");
  const roomForm = document.getElementById("room-form");
  const roomModalTitle = document.getElementById("room-modal-title");
  const roomIconInput = document.getElementById("room-icon-input");
  const roomNameInput = document.getElementById("room-name-input");
  const roomRetentionInput = document.getElementById("room-retention-input");
  const deleteRoomBtn = document.getElementById("delete-room-btn");

  const replyModal = document.getElementById("reply-modal");
  const replyForm = document.getElementById("reply-form");
  const replyAuthorSelect = document.getElementById("reply-author-select");
  const replyTextInput = document.getElementById("reply-text-input");

  const participantsModal = document.getElementById("participants-modal");
  const participantsList = document.getElementById("participants-list");
  const addParticipantForm = document.getElementById("add-participant-form");

  // Theme & Font
  function applyAppearance() {
    document.documentElement.setAttribute("data-theme", state.theme || "paper");
    document.documentElement.setAttribute("data-font", state.fontSize || "normal");
    document.querySelectorAll("[data-theme-btn]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.themeBtn === state.theme);
    });
    document.querySelectorAll("[data-font-btn]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.fontBtn === state.fontSize);
    });
  }

  document.querySelectorAll("[data-theme-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.themeBtn;
      saveState();
      applyAppearance();
    });
  });

  document.querySelectorAll("[data-font-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.fontSize = btn.dataset.fontBtn;
      saveState();
      applyAppearance();
    });
  });

  // Sidebar Mobile Toggle
  function openSidebar() {
    sidebar.classList.add("open");
    backdrop.hidden = false;
  }
  function closeSidebar() {
    sidebar.classList.remove("open");
    backdrop.hidden = true;
  }
  document.getElementById("open-sidebar-btn").addEventListener("click", openSidebar);
  document.getElementById("close-sidebar-btn").addEventListener("click", closeSidebar);
  backdrop.addEventListener("click", closeSidebar);

  // Render Rooms
  function renderRooms() {
    const active = getActiveRoom();
    state.activeRoomId = active.id;
    roomListEl.innerHTML = "";
    state.rooms.forEach(room => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-item" + (room.id === active.id ? " active" : "");
      btn.innerHTML = `
        <span class="room-item-icon">${escapeHtml(room.icon || "📬")}</span>
        <span class="room-item-text">
          <span class="room-item-name">${escapeHtml(room.name)}</span>
          <span class="room-item-meta">글 ${room.posts.length} · 참가자 ${room.participants.length}</span>
        </span>
      `;
      btn.addEventListener("click", () => {
        state.activeRoomId = room.id;
        saveState();
        searchInput.value = "";
        renderAll();
        closeSidebar();
      });
      roomListEl.appendChild(btn);
    });
  }

  // Render Header & Chips
  function renderRoomHeader() {
    const room = getActiveRoom();
    currentRoomIcon.textContent = room.icon || "📬";
    currentRoomTitle.textContent = room.name;
    currentRoomMeta.textContent = `보관 ${room.retention} · 참가자 ${room.participants.length}명`;

    mentionChipsEl.innerHTML = "";
    const allChip = document.createElement("button");
    allChip.type = "button";
    allChip.className = "chip-btn";
    allChip.textContent = "@다들";
    allChip.addEventListener("click", () => insertMention("@다들 "));
    mentionChipsEl.appendChild(allChip);

    room.participants.forEach(p => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip-btn";
      chip.textContent = `${p.emoji} @${p.name}`;
      chip.addEventListener("click", () => insertMention(`@${p.name} `));
      mentionChipsEl.appendChild(chip);
    });
  }

  function insertMention(text) {
    const val = composerText.value;
    composerText.value = val ? (val.endsWith(" ") ? val + text : val + " " + text) : text;
    composerText.focus();
  }

  // Render Feed
  function renderFeed() {
    const room = getActiveRoom();
    const q = searchInput.value.trim().toLowerCase();
    const filtered = q
      ? room.posts.filter(p =>
          p.text.toLowerCase().includes(q) ||
          p.replies.some(r => r.text.toLowerCase().includes(q) || r.author.toLowerCase().includes(q))
        )
      : room.posts;

    postCountBadge.textContent = `${filtered.length}개 글`;
    feedEl.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = q
        ? "검색 결과가 없습니다."
        : "아직 올라온 글이 없어요.<br/>아래 입력칸에 첫 질문이나 메모를 남겨 보세요!";
      feedEl.appendChild(empty);
      return;
    }

    filtered.forEach(post => {
      const card = document.createElement("article");
      card.className = "post-card";

      const repliesHtml = post.replies
        .map(r => `
          <div class="reply-item">
            <div class="reply-head">
              <span class="author-badge">
                <span>${escapeHtml(r.emoji || "🤖")}</span>
                <span>${escapeHtml(r.author)}</span>
                <span class="reply-tag">${escapeHtml(r.kind || "AI")}</span>
              </span>
              <span>
                <span class="post-time">${formatTime(r.createdAt)}</span>
                <button type="button" class="mini-btn" data-del-reply="${post.id}:${r.id}">삭제</button>
              </span>
            </div>
            <div class="reply-body">${renderRichText(r.text)}</div>
          </div>
        `)
        .join("");

      card.innerHTML = `
        <div class="post-head">
          <span class="author-badge">
            <span>${escapeHtml(post.emoji || "✍️")}</span>
            <span>${escapeHtml(post.author || "나")}</span>
          </span>
          <span>
            <span class="post-time">${formatTime(post.createdAt)}</span>
            <button type="button" class="mini-btn" data-del-post="${post.id}">삭제</button>
          </span>
        </div>
        ${post.text ? `<div class="post-body">${renderRichText(post.text)}</div>` : ""}
        ${post.image ? `<img class="post-image" src="${post.image}" alt="첨부 사진" />` : ""}
        <div class="post-actions">
          <button type="button" class="ghost-btn" data-copy-post="${post.id}">📋 질문 복사</button>
          <button type="button" class="ghost-btn" data-reply-post="${post.id}">💬 답글 · AI 답 옮기기</button>
        </div>
        ${post.replies.length ? `<div class="replies">${repliesHtml}</div>` : ""}
      `;

      feedEl.appendChild(card);
    });

    feedEl.querySelectorAll("[data-copy-post]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const room = getActiveRoom();
        const post = room.posts.find(p => p.id === btn.dataset.copyPost);
        if (!post || !post.text) return;
        try {
          await navigator.clipboard.writeText(post.text);
          const orig = btn.textContent;
          btn.textContent = "✓ 복사됨";
          setTimeout(() => { btn.textContent = orig; }, 1400);
        } catch {
          alert("복사에 실패했습니다.");
        }
      });
    });
    feedEl.querySelectorAll("[data-reply-post]").forEach(btn => {
      btn.addEventListener("click", () => openReplyModal(btn.dataset.replyPost));
    });
    feedEl.querySelectorAll("[data-del-post]").forEach(btn => {
      btn.addEventListener("click", () => {
        const room = getActiveRoom();
        room.posts = room.posts.filter(p => p.id !== btn.dataset.delPost);
        saveState();
        renderAll();
      });
    });
    feedEl.querySelectorAll("[data-del-reply]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [postId, replyId] = btn.dataset.delReply.split(":");
        const room = getActiveRoom();
        const post = room.posts.find(p => p.id === postId);
        if (post) {
          post.replies = post.replies.filter(r => r.id !== replyId);
          saveState();
          renderFeed();
        }
      });
    });
  }

  // Image Resizing
  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxEdge = 1100;
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          const ratio = Math.min(maxEdge / width, maxEdge / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        pendingImage = canvas.toDataURL("image/jpeg", 0.82);
        renderPreview();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderPreview() {
    if (!pendingImage) {
      composerPreview.hidden = true;
      composerPreview.innerHTML = "";
      return;
    }
    composerPreview.hidden = false;
    composerPreview.innerHTML = `
      <img src="${pendingImage}" alt="미리보기" />
      <button type="button" class="ghost-btn" id="remove-preview-btn">사진 빼기</button>
    `;
    document.getElementById("remove-preview-btn").addEventListener("click", () => {
      pendingImage = null;
      composerImageInput.value = "";
      renderPreview();
    });
  }

  composerImageInput.addEventListener("change", e => {
    if (e.target.files[0]) handleImageFile(e.target.files[0]);
  });

  composerText.addEventListener("paste", e => {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        handleImageFile(item.getAsFile());
        break;
      }
    }
  });

  composerText.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      composerForm.requestSubmit();
    }
  });

  composerForm.addEventListener("submit", e => {
    e.preventDefault();
    const text = composerText.value.trim();
    if (!text && !pendingImage) return;

    const room = getActiveRoom();
    room.posts.unshift({
      id: uid(),
      author: "나",
      emoji: "✍️",
      text,
      image: pendingImage,
      createdAt: Date.now(),
      replies: []
    });
    composerText.value = "";
    pendingImage = null;
    composerImageInput.value = "";
    renderPreview();
    saveState();
    renderAll();
    feedEl.scrollTop = 0;
  });

  searchInput.addEventListener("input", renderFeed);

  // Room Modal
  document.getElementById("new-room-btn").addEventListener("click", () => {
    editingRoomId = null;
    roomModalTitle.textContent = "새 방 만들기";
    roomIconInput.value = "📬";
    roomNameInput.value = "";
    roomRetentionInput.value = "30일";
    deleteRoomBtn.hidden = true;
    roomModal.showModal();
  });

  document.getElementById("room-settings-btn").addEventListener("click", () => {
    const room = getActiveRoom();
    editingRoomId = room.id;
    roomModalTitle.textContent = "방 설정";
    roomIconInput.value = room.icon || "📬";
    roomNameInput.value = room.name;
    roomRetentionInput.value = room.retention || "30일";
    deleteRoomBtn.hidden = state.rooms.length <= 1;
    roomModal.showModal();
  });

  roomForm.addEventListener("submit", e => {
    e.preventDefault();
    const icon = roomIconInput.value.trim() || "📬";
    const name = roomNameInput.value.trim();
    const retention = roomRetentionInput.value;
    if (!name) return;

    if (editingRoomId) {
      const room = state.rooms.find(r => r.id === editingRoomId);
      if (room) {
        room.icon = icon;
        room.name = name;
        room.retention = retention;
      }
    } else {
      const newRoom = {
        id: uid(),
        icon,
        name,
        retention,
        participants: DEFAULT_ASSISTANTS().map(p => ({ ...p, id: uid() })),
        posts: []
      };
      state.rooms.unshift(newRoom);
      state.activeRoomId = newRoom.id;
    }
    saveState();
    roomModal.close();
    renderAll();
    closeSidebar();
  });

  deleteRoomBtn.addEventListener("click", () => {
    if (state.rooms.length <= 1) return;
    state.rooms = state.rooms.filter(r => r.id !== editingRoomId);
    state.activeRoomId = state.rooms[0].id;
    saveState();
    roomModal.close();
    renderAll();
  });

  // Reply Modal
  function openReplyModal(postId) {
    replyingPostId = postId;
    const room = getActiveRoom();
    replyAuthorSelect.innerHTML = `<option value="self">✍️ 나 (직접 메모)</option>`;
    room.participants.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.emoji} ${p.name} (${p.kind})`;
      replyAuthorSelect.appendChild(opt);
    });
    if (room.participants.length > 0) {
      replyAuthorSelect.value = room.participants[0].id;
    }
    replyTextInput.value = "";
    replyModal.showModal();
  }

  replyForm.addEventListener("submit", e => {
    e.preventDefault();
    const text = replyTextInput.value.trim();
    if (!text) return;
    const room = getActiveRoom();
    const post = room.posts.find(p => p.id === replyingPostId);
    if (!post) return;

    const val = replyAuthorSelect.value;
    let author = "나";
    let emoji = "✍️";
    let kind = "직접 메모";
    if (val !== "self") {
      const p = room.participants.find(item => item.id === val);
      if (p) {
        author = p.name;
        emoji = p.emoji;
        kind = p.kind === "AI" ? "AI 답 옮기기" : "사람";
      }
    }

    post.replies.push({
      id: uid(),
      authorId: val,
      author,
      emoji,
      kind,
      text,
      createdAt: Date.now()
    });
    saveState();
    replyModal.close();
    renderFeed();
  });

  // Participants Modal
  function renderParticipants() {
    const room = getActiveRoom();
    participantsList.innerHTML = "";
    room.participants.forEach(p => {
      const li = document.createElement("li");
      li.className = "participant-row";
      li.innerHTML = `
        <span>${escapeHtml(p.emoji)} <strong>${escapeHtml(p.name)}</strong> <small>(${escapeHtml(p.kind)})</small></span>
        <button type="button" class="mini-btn" data-remove-part="${p.id}">제거</button>
      `;
      participantsList.appendChild(li);
    });
    participantsList.querySelectorAll("[data-remove-part]").forEach(btn => {
      btn.addEventListener("click", () => {
        const room = getActiveRoom();
        room.participants = room.participants.filter(p => p.id !== btn.dataset.removePart);
        saveState();
        renderParticipants();
        renderRoomHeader();
      });
    });
  }

  document.getElementById("participants-btn").addEventListener("click", () => {
    renderParticipants();
    participantsModal.showModal();
  });

  addParticipantForm.addEventListener("submit", e => {
    e.preventDefault();
    const emoji = document.getElementById("part-emoji").value.trim() || "🤖";
    const name = document.getElementById("part-name").value.trim();
    const kind = document.getElementById("part-kind").value;
    if (!name) return;

    const room = getActiveRoom();
    room.participants.push({ id: uid(), emoji, name, kind });
    document.getElementById("part-name").value = "";
    saveState();
    renderParticipants();
    renderRoomHeader();
  });

  // Close Modals
  document.querySelectorAll("[data-close-modal]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeModal).close();
    });
  });

  // Export / Import
  document.getElementById("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `my-mailbox-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const importFile = document.getElementById("import-file");
  document.getElementById("import-btn").addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (!imported || !Array.isArray(imported.rooms) || imported.rooms.length === 0) {
          alert("올바른 우편함 백업 파일이 아닙니다.");
          return;
        }
        state = imported;
        saveState();
        renderAll();
      } catch {
        alert("파일을 읽을 수 없습니다.");
      }
    };
    reader.readAsText(file);
    importFile.value = "";
  });

  function renderAll() {
    applyAppearance();
    renderRooms();
    renderRoomHeader();
    renderFeed();
  }

  renderAll();
})();
