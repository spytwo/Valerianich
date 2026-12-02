let currentUser = null;
let otherUser = null;
let socket = null;

let reconnectTimer = null;
let reconnectDelay = 1000;

const MAX_RECONNECT_DELAY = 30000;

const messageForm = document.querySelector("#message-form");
const messageInput = document.querySelector("#message-input");
const messagesContainer = document.querySelector(".messages");
const logoutButton = document.querySelector("#logout-button");
const chatAvatar = document.querySelector("#chat-avatar");
const chatUserName = document.querySelector("#chat-user-name");
const chatUserStatus = document.querySelector("#chat-user-status");

const conversationList = document.querySelector(".conversation-list");


function renderConversation() {
    conversationList.replaceChildren();

    const item = document.createElement("button");
    item.classList.add("conversation-item", "active");
    item.type = "button";

    const avatar = document.createElement("div");
    avatar.classList.add("avatar");
    avatar.textContent = otherUser.display_name.charAt(0).toUpperCase();

    const info = document.createElement("div");
    info.classList.add("conversation-info");

    const top = document.createElement("div");
    top.classList.add("conversation-top");

    const name = document.createElement("span");
    name.classList.add("conversation-name");
    name.textContent = otherUser.display_name;

    const time = document.createElement("time");

    const lastMessage = document.createElement("p");
    lastMessage.classList.add("last-message");
    lastMessage.textContent = "Нет сообщений";

    top.append(name, time);
    info.append(top, lastMessage);
    item.append(avatar, info);

    conversationList.append(item);

    chatAvatar.textContent = avatar.textContent;
    chatUserName.textContent = otherUser.display_name;
    chatUserStatus.textContent = "";
}

function updateConversationPreview(messages) {
    const lastMessage = messages.at(-1);

    const preview = conversationList.querySelector(".last-message");
    const time = conversationList.querySelector(".conversation-top time");

    if (!preview || !time) {
        return;
    }

    if (!lastMessage) {
        preview.textContent = "Нет сообщений";
        time.textContent = "";
        return;
    }

    const sender =
        lastMessage.sender_id === currentUser.id
            ? "Вы"
            : otherUser.display_name;

    preview.textContent = `${sender}: ${lastMessage.text}`;

    time.textContent = new Date(
        lastMessage.created_at,
    ).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function renderNewMessage(messageData) {
    const message = document.createElement("div");

    const messageType =
        messageData.sender_id === currentUser.id ? "sent" : "received";

    message.classList.add("message", messageType);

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
    messagesContainer.append(message);

    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    updateConversationPreview([messageData]);
}

function renderMessages(messages) {
    messagesContainer.replaceChildren();

    messages.forEach((messageData) => {
        const message = document.createElement("div");

        const messageType =
            messageData.sender_id === currentUser.id ? "sent" : "received";

        message.classList.add("message", messageType);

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
        messagesContainer.append(message);
    });

    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    updateConversationPreview(messages);
}

async function loadMessages() {
    const response = await fetch("/api/messages/");

    if (!response.ok) {
        throw new Error("Failed to load messages");
    }

    const messages = await response.json();

    renderMessages(messages);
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
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

    socket = new WebSocket(
        `${protocol}//${window.location.host}/ws`,
    );

    socket.onopen = () => {
        console.log("WebSocket connected");

        reconnectDelay = 1000;

        if (reconnectTimer !== null) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    };

    socket.onmessage = (event) => {
        const messageData = JSON.parse(event.data);

        if (messageData.type === "error") {
            console.error("WebSocket error:", messageData.detail);
            return;
        }

        renderNewMessage(messageData);
    };

    socket.onclose = () => {
        console.log("WebSocket disconnected. Reconnecting...");
        scheduleReconnect();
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

        await loadOtherUser();
        await loadMessages();
        connectWebSocket();
    } catch (error) {
        console.error("Application loading error:", error);
        alert("Unable to load the chat");
    }
}

async function loadOtherUser() {
    const response = await fetch("/api/users/");

    if (!response.ok) {
        throw new Error("Failed to load users");
    }

    const users = await response.json();

    otherUser = users.find((user) => user.id !== currentUser.id);

    if (!otherUser) {
        throw new Error("Conversation partner not found");
    }

    renderConversation();
}

messageForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = messageInput.value.trim();

    if (!text) {
        return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
        alert("Connection to server is not ready");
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

        window.location.href = "/";
    } catch (error) {
        console.error("Logout error:", error);
        alert("Unable to log out");
    }
});

loadCurrentUser();
