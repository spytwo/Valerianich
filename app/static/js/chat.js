
const messageForm = document.querySelector("#message-form");
const messageInput = document.querySelector("#message-input");
const messagesContainer = document.querySelector(".messages");

const chatAvatar = document.querySelector("#chat-avatar");
const chatUserName = document.querySelector("#chat-user-name");
const chatUserStatus = document.querySelector("#chat-user-status");
const conversationList = document.querySelector(".conversation-list");

const newChatButton = document.querySelector(".new-chat-button");
const newChatModal = document.querySelector("#new-chat-modal");
const closeNewChatButton = document.querySelector("#close-new-chat");
const userSearch = document.querySelector("#user-search");
const userList = document.querySelector("#user-list");

// Тестовые данные пользователей и диалогов

const conversations = {
    1: {
        userId: 1,
        name: "Александра",
        avatar: "А",
        status: "В сети",
        messages: [
            {
                text: "Привет! Как дела?",
                time: "14:30",
                type: "received",
            },
            {
                text: "Привет! Всё хорошо, спасибо 😊",
                time: "14:31",
                type: "sent",
            },
            {
                text: "Хорошо, договорились!",
                time: "14:32",
                type: "received",
            },
        ],
    },
    2: {
        userId: 2,
        name: "Иван",
        avatar: "И",
        status: "Не в сети",
        messages: [
            {
                text: "Я звонил",
                time: "Вчера",
                type: "received",
            },
        ],
    },
    3: {
        userId: 3,
        name: "Сергей",
        avatar: "С",
        status: "Не в сети",
        messages: [],
    },
};

// Текущий открытый диалог

let activeConversationId = 1;

// Получение текущего времени

function getCurrentTime() {
    return new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

// Отображение сообщений

function renderMessages(messages) {
    messagesContainer.replaceChildren();

    messages.forEach((messageData) => {
        const message = document.createElement("div");
        message.classList.add("message", messageData.type);

        const messageText = document.createElement("p");
        messageText.textContent = messageData.text;

        const messageTime = document.createElement("time");
        messageTime.textContent = messageData.time;

        message.append(messageText, messageTime);
        messagesContainer.append(message);
    });

    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Создание элемента диалога в боковой панели

function addConversationToSidebar(userId) {
    const conversation = conversations[userId];

    if (!conversation) {
        return;
    }

    const existingItem = conversationList.querySelector(
        `[data-user-id="${userId}"]`,
    );

    if (existingItem) {
        return;
    }

    const item = document.createElement("button");
    item.classList.add("conversation-item");
    item.type = "button";
    item.dataset.userId = userId;

    const avatar = document.createElement("div");
    avatar.classList.add("avatar");
    avatar.textContent = conversation.avatar;

    const info = document.createElement("div");
    info.classList.add("conversation-info");

    const top = document.createElement("div");
    top.classList.add("conversation-top");

    const name = document.createElement("span");
    name.classList.add("conversation-name");
    name.textContent = conversation.name;

    const time = document.createElement("time");

    const lastMessage = document.createElement("p");
    lastMessage.classList.add("last-message");
    lastMessage.textContent = "Нет сообщений";

    top.append(name, time);
    info.append(top, lastMessage);
    item.append(avatar, info);

    conversationList.append(item);
}

// Обновление последнего сообщения в списке диалогов

function updateConversationPreview(userId) {
    const conversation = conversations[userId];

    const item = conversationList.querySelector(
        `[data-user-id="${userId}"]`,
    );

    if (!conversation || !item) {
        return;
    }

    const lastMessage = conversation.messages.at(-1);

    const preview = item.querySelector(".last-message");
    const time = item.querySelector(".conversation-top time");

    preview.textContent = lastMessage
        ? lastMessage.text
        : "Нет сообщений";

    time.textContent = lastMessage
        ? lastMessage.time
        : "";
}

// Открытие диалога

function openConversation(userId) {
    const conversation = conversations[userId];

    if (!conversation) {
        return;
    }

    activeConversationId = userId;

    chatAvatar.textContent = conversation.avatar;
    chatUserName.textContent = conversation.name;
    chatUserStatus.textContent = conversation.status;

    renderMessages(conversation.messages);

    document.querySelectorAll(".conversation-item").forEach((item) => {
        item.classList.toggle(
            "active",
            Number(item.dataset.userId) === userId,
        );
    });
}

// Отправка сообщения

messageForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = messageInput.value.trim();

    if (!text) {
        return;
    }

    const conversation = conversations[activeConversationId];

    if (!conversation) {
        return;
    }

    conversation.messages.push({
        text,
        time: getCurrentTime(),
        type: "sent",
    });

    renderMessages(conversation.messages);
    updateConversationPreview(activeConversationId);

    messageInput.value = "";
});

// Переключение диалогов

conversationList.addEventListener("click", (event) => {
    const item = event.target.closest(".conversation-item");

    if (!item || !conversationList.contains(item)) {
        return;
    }

    const userId = Number(item.dataset.userId);

    openConversation(userId);
});

// Открытие модального окна

function openNewChatModal() {
    userSearch.value = "";

    userList.querySelectorAll(".user-item").forEach((item) => {
        item.hidden = false;
    });

    newChatModal.classList.add("open");
    userSearch.focus();
}

newChatButton.addEventListener("click", openNewChatModal);

// Закрытие модального окна

function closeNewChatModal() {
    newChatModal.classList.remove("open");
}

closeNewChatButton.addEventListener("click", closeNewChatModal);

// Закрытие при клике на затемнённый фон

newChatModal.addEventListener("click", (event) => {
    if (event.target === newChatModal) {
        closeNewChatModal();
    }
});

// Поиск пользователей

userSearch.addEventListener("input", () => {
    const searchText = userSearch.value.trim().toLowerCase();

    userList.querySelectorAll(".user-item").forEach((item) => {
        const userName = item.querySelector("span").textContent;

        item.hidden = !userName.toLowerCase().includes(searchText);
    });
});

// Выбор пользователя

userList.addEventListener("click", (event) => {
    const item = event.target.closest(".user-item");

    if (!item || !userList.contains(item)) {
        return;
    }

    const userId = Number(item.dataset.userId);

    if (!conversations[userId]) {
        return;
    }

    addConversationToSidebar(userId);
    openConversation(userId);
    closeNewChatModal();
});
