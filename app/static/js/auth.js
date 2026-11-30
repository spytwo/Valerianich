
const loginForm = document.querySelector("#login-form");

loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(loginForm);

    const username = formData.get("username");
    const password = formData.get("password");

    console.log("Username:", username);
    console.log("Password:", password);
});
