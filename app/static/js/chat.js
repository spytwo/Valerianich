let currentUser = null;
let conversations = [];
let currentConversation = null;
let socket = null;

let reconnectTimer = null;
let reconnectDelay = 1000;

const INITIAL_RECONNECT_DELAY = 1000;
const MAX_RECONNECT_DELAY = 30000;

const messageForm = document.querySelector("#message-form");
const messageInput = document.querySelector("#message-input");
const messagesContainer = document.querySelector(".messages");
const logoutButton = document.querySelector("#logout-button");

const chatAvatar = document.querySelector("#chat-avatar");
const chatUserName = document.querySelector("#chat-user-name");
const chatUserStatus = document.querySelector("#chat-user-status");

const conversationList = document.querySelector(".conversation-list");
const messenger = document.querySelector(".messenger");
const backButton = document.querySelector("#back-button");

function getMessageDateKey(dateString) {
    const date = new Date(dateString);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function createDateSeparator(dateString) {
    const separator = document.createElement("div");
    separator.classList.add("date-separator");

    const label = document.createElement("span");

    label.textContent = new Date(dateString).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    separator.append(label);

    return separator;
}

function createMessageElement(messageData) {
    const message = document.createElement("div");

    const messageType =
        messageData.sender_id === currentUser.id ? "sent" : "received";

    message.classList.add("message", messageType);
    message.dataset.date = getMessageDateKey(messageData.created_at);

    const messageText = document.createElement("p");
    messageText.textContent = messageData.text;

    const messageTime = document.createElement("time");
    messageTime.textContent = new Date(
        messageData.created_at,
    ).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });

    message.append(messageText, messageTime);

    return message;
}

function renderConversations() {
    conversationList.replaceChildren();

    conversations.forEach((conversation) => {
        const user = conversation.other_user;

        const item = document.createElement("button");
        item.classList.add("conversation-item");
        item.type = "button";
        item.dataset.conversationId = conversation.id;

        if (currentConversation?.id === conversation.id) {
            item.classList.add("active");
        }

        const avatar = document.createElement("div");
        avatar.classList.add("avatar");
        avatar.textContent = user.display_name.charAt(0).toUpperCase();

        const info = document.createElement("div");
        info.classList.add("conversation-info");

        const top = document.createElement("div");
        top.classList.add("conversation-top");

        const name = document.createElement("span");
        name.classList.add("conversation-name");
        name.textContent = user.display_name;

        const time = document.createElement("time");

        const lastMessage = document.createElement("p");
        lastMessage.classList.add("last-message");

        const message = conversation.last_message;

        if (message) {
            const sender =
                message.sender_id === currentUser.id
                    ? "Вы"
                    : user.display_name;

            lastMessage.textContent = `${sender}: ${message.text}`;

            time.textContent = new Date(
                message.created_at,
            ).toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
            });
        } else {
            lastMessage.textContent = "Нет сообщений";
            time.textContent = "";
        }

        top.append(name, time);
        info.append(top, lastMessage);
        item.append(avatar, info);

        item.addEventListener("click", () => {
            selectConversation(conversation.id);
        });

        conversationList.append(item);
    });

    if (currentConversation) {
        chatAvatar.textContent =
            currentConversation.other_user.display_name
                .charAt(0)
                .toUpperCase();

        chatUserName.textContent =
            currentConversation.other_user.display_name;

        chatUserStatus.textContent = "";
    }
}

function updateConversationPreview(messages) {
    if (!currentConversation || messages.length === 0) {
        return;
    }

    const conversationItem = conversationList.querySelector(
        `[data-conversation-id="${currentConversation.id}"]`,
    );

    if (!conversationItem) {
        return;
    }

    const lastMessage = messages.at(-1);
    currentConversation.last_message = lastMessage;

    const preview = conversationItem.querySelector(".last-message");
    const time = conversationItem.querySelector(".conversation-top time");

    const sender =
        lastMessage.sender_id === currentUser.id
            ? "Вы"
            : currentConversation.other_user.display_name;

    preview.textContent = `${sender}: ${lastMessage.text}`;

    time.textContent = new Date(
        lastMessage.created_at,
    ).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function renderNewMessage(messageData) {
    const currentDate = getMessageDateKey(messageData.created_at);
    const lastElement = messagesContainer.lastElementChild;

    if (!lastElement || lastElement.dataset.date !== currentDate) {
        messagesContainer.append(
            createDateSeparator(messageData.created_at),
        );
    }

    const message = createMessageElement(messageData);

    messagesContainer.append(message);

    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    updateConversationPreview([messageData]);
}

function renderMessages(messages) {
    messagesContainer.replaceChildren();

    const fragment = document.createDocumentFragment();

    let previousDate = null;

    messages.forEach((messageData) => {
        const currentDate = getMessageDateKey(messageData.created_at);

        if (currentDate !== previousDate) {
            fragment.append(createDateSeparator(messageData.created_at));
            previousDate = currentDate;
        }

        fragment.append(createMessageElement(messageData));
    });

    messagesContainer.append(fragment);

    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    updateConversationPreview(messages);
}

async function loadMessages(conversationId) {
    if (conversationId === undefined || conversationId === null) {
        return;
    }

    const response = await fetch(
        `/api/conversations/${conversationId}/messages`,
    );

    if (response.status === 401) {
        window.location.href = "/";
        return;
    }

    if (!response.ok) {
        throw new Error("Failed to load messages");
    }

    const messages = await response.json();

    if (!Array.isArray(messages)) {
        throw new Error("Invalid messages response");
    }

    if (currentConversation?.id !== conversationId) {
        return;
    }

    renderMessages(messages);
}

async function selectConversation(conversationId) {
    const conversation = conversations.find(
        (item) => item.id === conversationId,
    );

    if (!conversation) {
        return;
    }

    if (currentConversation?.id === conversationId) {
        messenger.classList.remove("show-conversations");
        messenger.classList.add("show-chat");
        return;
    }

    currentConversation = conversation;

    messenger.classList.remove("show-conversations");
    messenger.classList.add("show-chat");

    if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    if (socket) {
        socket.onclose = null;
        socket.close();
        socket = null;
    }

    reconnectDelay = INITIAL_RECONNECT_DELAY;

    messagesContainer.replaceChildren();
    renderConversations();

    try {
        await loadMessages(conversationId);

        if (currentConversation.id !== conversationId) {
            return;
        }

        connectWebSocket();
    } catch (error) {
        console.error("Conversation loading error:", error);
        alert("Не удалось загрузить диалог");
    }
}

function scheduleReconnect() {
    if (reconnectTimer !== null) {
        return;
    }

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectWebSocket();
    }, reconnectDelay);

    reconnectDelay = Math.min(
        reconnectDelay * 2,
        MAX_RECONNECT_DELAY,
    );
}

function connectWebSocket() {
    if (!currentConversation) {
        return;
    }

    if (
        socket &&
        (
            socket.readyState === WebSocket.CONNECTING ||
            socket.readyState === WebSocket.OPEN
        )
    ) {
        return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const conversationId = currentConversation.id;

    socket = new WebSocket(
        `${protocol}//${window.location.host}/ws/${conversationId}`,
    );

    socket.onopen = () => {
        console.log(
            `WebSocket connected: conversation_id=${conversationId}`,
        );

        reconnectDelay = INITIAL_RECONNECT_DELAY;

        if (reconnectTimer !== null) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    };

    socket.onmessage = (event) => {
        try {
            const messageData = JSON.parse(event.data);

            if (messageData.type === "error") {
                console.error("WebSocket error:", messageData.detail);
                return;
            }

            if (
                typeof messageData.id !== "number" ||
                typeof messageData.sender_id !== "number" ||
                typeof messageData.text !== "string" ||
                typeof messageData.created_at !== "string"
            ) {
                console.error("Invalid WebSocket message:", messageData);
                return;
            }

            if (currentConversation?.id !== conversationId) {
                return;
            }

            renderNewMessage(messageData);
        } catch (error) {
            console.error("Failed to process WebSocket message:", error);
        }
    };

    socket.onclose = (event) => {
        console.log(
            `WebSocket disconnected: conversation_id=${conversationId}, code=${event.code}`,
        );

        if (event.code === 1008) {
            window.location.href = "/";
            return;
        }

        if (currentConversation?.id === conversationId) {
            scheduleReconnect();
        }
    };

    socket.onerror = (error) => {
        console.error("WebSocket connection error:", error);
    };
}

async function loadCurrentUser() {
    try {
        const response = await fetch("/api/auth/me");

        if (!response.ok) {
            window.location.href = "/";
            return;
        }

        currentUser = await response.json();

        await loadConversations();
    } catch (error) {
        console.error("Application loading error:", error);
        alert("Не удалось загрузить чат");
    }
}

async function loadConversations() {
    const response = await fetch("/api/conversations/");

    if (response.status === 401) {
        window.location.href = "/";
        return;
    }

    if (!response.ok) {
        throw new Error("Failed to load conversations");
    }

    conversations = await response.json();

    if (!Array.isArray(conversations)) {
        throw new Error("Invalid conversations response");
    }

    messenger.classList.add("show-conversations");
    messenger.classList.remove("show-chat");

    if (conversations.length === 0) {
        currentConversation = null;

        conversationList.replaceChildren();
        messagesContainer.replaceChildren();

        chatAvatar.textContent = "";
        chatUserName.textContent = "Нет диалогов";
        chatUserStatus.textContent = "";

        return;
    }

    renderConversations();

    await selectConversation(conversations[0].id);
}

backButton.addEventListener("click", () => {
    messenger.classList.remove("show-chat");
    messenger.classList.add("show-conversations");
});

messageForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = messageInput.value.trim();

    if (!text) {
        return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
        alert("Соединение с сервером ещё не установлено");
        return;
    }

    socket.send(JSON.stringify({ text }));

    messageInput.value = "";
});

logoutButton.addEventListener("click", async () => {
    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST",
        });

        if (!response.ok) {
            throw new Error("Logout failed");
        }

        if (reconnectTimer !== null) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }

        if (socket) {
            socket.onclose = null;
            socket.close();
            socket = null;
        }

        window.location.href = "/";
    } catch (error) {
        console.error("Logout error:", error);
        alert("Не удалось выйти из аккаунта");
    }
});

loadCurrentUser();