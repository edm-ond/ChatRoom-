// Firebase Config (replace with yours)
const firebaseConfig = {
  apiKey: "AIzaSyADWQNuAB7Xeb0rvMweo3WIEQMGE2Vwyr8",
  authDomain: "chatroom-19d17.firebaseapp.com",
  projectId: "chatroom-19d17",
  storageBucket: "chatroom-19d17.firebasestorage.app",
  messagingSenderId: "662601597608",
  appId: "1:662601597608:web:c597d01c72d9f75b55389d",
  measurementId: "G-KTXLNCY60T"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;
let currentDM = null;

// Simple bad words filter
const badWords = ["fuck", "shit", "bitch", "asshole"];

function filterMessage(text) {
    let cleaned = text;
    badWords.forEach(word => {
        const re = new RegExp(word, "gi");
        cleaned = cleaned.replace(re, "****");
    });
    return cleaned;
}

// Phone login
window.onload = () => {
    new firebase.auth.RecaptchaVerifier("recaptcha-container");

    document.getElementById("sendCode").onclick = sendCode;
    document.getElementById("verifyCode").onclick = verifyCode;
    document.getElementById("sendMsg").onclick = sendMessage;

    loadUsers();
};

let verificationId;

function sendCode() {
    const phone = document.getElementById("phone").value;
    auth.signInWithPhoneNumber(phone, window.recaptchaVerifier)
        .then(result => { verificationId = result.verificationId; });
}

function verifyCode() {
    const code = document.getElementById("code").value;
    const credential = firebase.auth.PhoneAuthProvider.credential(verificationId, code);

    auth.signInWithCredential(credential).then(user => {
        currentUser = user;
        showChatScreen();
        saveUser(user.phoneNumber);
    });
}

function showChatScreen() {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("chat-screen").classList.remove("hidden");

    document.getElementById("user-phone").textContent = currentUser.phoneNumber;

    loadMessages("public");
}

function saveUser(phone) {
    db.collection("users").doc(phone).set({ phone }, { merge: true });
}

function loadUsers() {
    db.collection("users").onSnapshot(snap => {
        const list = document.getElementById("users-list");
        list.innerHTML = "<h3>Users</h3>";
        snap.forEach(doc => {
            const user = doc.data();

            const div = document.createElement("div");
            div.textContent = user.phone;
            div.onclick = () => openDM(user.phone);

            list.appendChild(div);
        });
    });
}

function openDM(phone) {
    currentDM = phone;
    document.getElementById("dm-info").textContent = "DM with " + phone;
    loadMessages(phone);
}

function loadMessages(room) {
    db.collection("messages")
        .where("room", "==", room)
        .orderBy("time")
        .onSnapshot(snap => {
            const chat = document.getElementById("chat-box");
            chat.innerHTML = "";

            snap.forEach(doc => {
                const m = doc.data();
                const div = document.createElement("div");
                div.className = "msg " + (m.sender === currentUser.phoneNumber ? "self" : "");
                div.textContent = m.sender + ": " + m.text;
                chat.appendChild(div);
            });

            chat.scrollTop = chat.scrollHeight;
        });
}

function sendMessage() {
    let text = document.getElementById("msgInput").value;
    if (!text) return;

    text = filterMessage(text);

    db.collection("messages").add({
        room: currentDM || "public",
        sender: currentUser.phoneNumber,
        text,
        time: firebase.firestore.FieldValue.serverTimestamp()
    });

    document.getElementById("msgInput").value = "";
}