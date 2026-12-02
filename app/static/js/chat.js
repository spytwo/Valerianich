let currentUser = null;
let otherUser = null;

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


messageForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const text = messageInput.value.trim();

    if (!text) {
        return;
    }

    try {
        const response = await fetch("/api/messages/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            throw new Error("Failed to send message");
        }

        await response.json();

        messageInput.value = "";

        await loadMessages();
    } catch (error) {
        console.error("Message sending error:", error);
        alert("Unable to send message");
    }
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

setInterval(async () => {
    if (!currentUser) {
        return;
    }

    try {
        await loadMessages();
    } catch (error) {
        console.error("Messages polling error:", error);
    }
}, 3000);
