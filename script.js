var x = document.getElementById("login");
var y = document.getElementById("register");
var z = document.getElementById("btn");

const API_BASE = "http://localhost:3000";

function register() {
    x.style.left = "-400px";
    y.style.left = "40px";
    z.style.left = "110px";
}

function login() {
    x.style.left = "40px";
    y.style.left = "450px";
    z.style.left = "0";
}

// --- ADMIN & USER LINKING LOGIC ---

// 1. Handle Login (Access Portal)
document.getElementById('login').addEventListener('submit', async function(e) {
    e.preventDefault();
    const role = document.getElementById("login-role").value;
    const enteredKey = document.getElementById("login-admin-key").value;
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
        const response = await fetch(`${API_BASE}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                role,
                email,
                password,
                adminKey: enteredKey || null
            })
        });

        const data = await response.json();
        if (!response.ok) {
            alert(data.message || "Login failed.");
            return;
        }

        localStorage.setItem("userRole", data.role);
        localStorage.setItem("userName", data.name || "");
    } catch (err) {
        alert("Unable to reach the server. Is it running?");
        return;
    }

    if (role === "admin") {
        window.location.href = "admin-dashboard.html";
    } else if (role === "parent" || role === "student") {
        window.location.href = "student-parent.html";
    } else if (role === "guidance") {
        alert("Redirecting to Teacher/Guidance Portal...");
        // Updated to link to your teacher dashboard
        window.location.href = "teacher-dashboard.html"; 
    }
});

// 2. Handle Registration
document.getElementById('register').addEventListener('submit', async function(e) {
    e.preventDefault();
    const role = document.getElementById("role-select").value;
    const enteredKey = document.getElementById("admin-key").value;
    const name = document.getElementById("register-name").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;
    const idNumber = document.getElementById("id-number").value;

    try {
        const response = await fetch(`${API_BASE}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                role,
                name,
                email,
                password,
                idNumber,
                adminKey: enteredKey || null
            })
        });

        const data = await response.json();
        if (!response.ok) {
            alert(data.message || "Registration failed.");
            return;
        }

    } catch (err) {
        alert("Unable to reach the server. Is it running?");
        return;
    }

    if (role === "admin") {
        alert("Admin Registered Successfully! Please log in.");
    } else if (role === "guidance") {
        alert("Teacher Account Created Successfully! Please log in.");
    } else {
        alert("Account Created Successfully! Please log in.");
    }

    this.reset();
    login();
});

// --- UI DYNAMIC FIELDS ---

function checkRole() {
    var role = document.getElementById("role-select").value;
    var idContainer = document.getElementById("id-field-container");
    var idInput = document.getElementById("id-number");
    var adminField = document.getElementById("admin-key-container");

    adminField.style.display = (role === "admin") ? "block" : "none";

    if (role === "parent") {
        idContainer.style.display = "none";
        idInput.removeAttribute("required");
    } else {
        idContainer.style.display = "block";
        idInput.setAttribute("required", "true");
        idInput.placeholder = (role === "student") ? "Student ID" : (role === "guidance") ? "Employee ID" : "ID Number";
    }
}

function checkLoginRole() {
    var role = document.getElementById("login-role").value;
    var adminField = document.getElementById("login-admin-key-container");
    adminField.style.display = (role === "admin") ? "block" : "none";
}