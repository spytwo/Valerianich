const loginForm = document.querySelector("#login-form");

if (loginForm) {
    const submitButton = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (submitButton?.disabled) {
            return;
        }

        const formData = new FormData(loginForm);

        const username = formData.get("username");
        const password = formData.get("password");

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            alert("Введите логин и пароль");
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username: username.trim(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.detail || "Не удалось войти");
                return;
            }

            window.location.href = "/chat";
        } catch (error) {
            console.error("Login error:", error);
            alert("Не удалось подключиться к серверу");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
}
