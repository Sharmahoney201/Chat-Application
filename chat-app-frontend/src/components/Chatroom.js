
import React, {useState } from 'react';
import { over } from 'stompjs';
import SockJS from 'sockjs-client';

let stompClient = null;

const ChatRoom = () => {

  const [publicChats, setPublicChats] = useState([]);
  const [privateChats, setPrivateChats] = useState(new Map());
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState("CHATROOM");

  const [userData, setUserData] = useState({
    username: '',
    connected: false,
    message: ''
  });

  const onError = (err) => {
    console.error("WebSocket connection error:", err);
  };
  /* ---------------- CONNECT ---------------- */

  const connect = () => {
    const sock = new SockJS('http://localhost:8080/ws');
    stompClient = over(sock);
    stompClient.connect({}, onConnected, onError);
  };

  const onConnected = () => {

    stompClient.subscribe('/chatroom/public', onMessageReceived);
    stompClient.subscribe('/chatroom/users', onUsersReceived);
    stompClient.subscribe(
      '/user/' + userData.username + '/private',
      onPrivateMessage
    );

    userJoin();

    setUserData(prev => ({
      ...prev,
      connected: true
    }));
  };

  /* ---------------- JOIN ---------------- */

  const userJoin = () => {
    stompClient.send(
      "/app/message",
      {},
      JSON.stringify({
        senderName: userData.username,
        status: "JOIN"
      })
    );
  };

  /* ---------------- RECEIVE ---------------- */

  const onMessageReceived = (payload) => {
  const data = JSON.parse(payload.body);

  // Ignore self-echo
  if (data.senderName === userData.username) return;

  if (data.message) {
    setPublicChats(prev => [...prev, data]);
  }
};


  const onUsersReceived = (payload) => {
    const users = JSON.parse(payload.body);
    setMembers(users);
  };

  const onPrivateMessage = (payload) => {
    const data = JSON.parse(payload.body);

    setPrivateChats(prev => {
      const map = new Map(prev);
      const list = map.get(data.senderName) || [];
      list.push(data);
      map.set(data.senderName, list);
      return map;
    });
  };

  /* ---------------- SEND ---------------- */

 const sendValue = () => {
  if (stompClient && userData.message.trim() !== "") {

    const chatMessage = {
      senderName: userData.username,
      message: userData.message,
      status: "MESSAGE"
    };

    // ✅ SHOW MESSAGE IMMEDIATELY (SELF MESSAGE)
    setPublicChats(prev => [...prev, chatMessage]);

    // 🔥 SEND TO SERVER
    stompClient.send(
      "/app/message",
      {},
      JSON.stringify(chatMessage)
    );

    setUserData(prev => ({ ...prev, message: "" }));
  }
};


  const sendPrivateValue = () => {
  if (tab === userData.username) {
    alert("You cannot send message to yourself");
    return;
  }

  if (stompClient && userData.message.trim() !== "") {
    const chatMessage = {
      senderName: userData.username,
      receiverName: tab,
      message: userData.message,
      status: "MESSAGE"
    };

    // show own private message immediately
    setPrivateChats(prev => {
      const map = new Map(prev);
      const list = map.get(tab) || [];
      list.push(chatMessage);
      map.set(tab, list);
      return map;
    });

    stompClient.send("/app/private-message", {}, JSON.stringify(chatMessage));
    setUserData(prev => ({ ...prev, message: "" }));
  }
};


  /* ---------------- INPUT ---------------- */

  const handleMessage = (e) => {
    setUserData(prev => ({ ...prev, message: e.target.value }));
  };

  const handleUsername = (e) => {
    setUserData(prev => ({ ...prev, username: e.target.value }));
  };

  const registerUser = () => {
    if (userData.username.trim() !== "") {
      connect();
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <div className="container">
      {userData.connected ? (

        <div className="chat-box">

          {/* MEMBERS */}
          <div className="member-list">
            <ul>
              <li
                className={`member ${tab === "CHATROOM" && "active"}`}
                onClick={() => setTab("CHATROOM")}
              >
                Chatroom
              </li>

              {members.map((name, index) => (
                <li
                  key={index}
                  className={`member ${tab === name && "active"}`}
                  onClick={() => name !== userData.username && setTab(name)}
                >
                  {name === userData.username ? "You" : name}
                </li>
              ))}
            </ul>
          </div>

          {/* CHAT AREA */}
          <div className="chat-content">
            <ul className="chat-messages">
              {(tab === "CHATROOM"
                ? publicChats
                : privateChats.get(tab) || []
              ).map((chat, index) => (
                <li
                  key={index}
                  className={`message ${chat.senderName === userData.username && "self"}`}
                >
                  <div className="avatar">
                    {chat.senderName === userData.username ? "You" : chat.senderName}
                  </div>
                  <div className="message-data">{chat.message}</div>
                </li>
              ))}
            </ul>

            <div className="send-message">
              <input
                type="text"
                className="input-message"
                placeholder="Enter message"
                value={userData.message}
                onChange={handleMessage}
              />
              <button
                type="button"
                className="send-button"
                onClick={tab === "CHATROOM" ? sendValue : sendPrivateValue}
              >
                Send
              </button>
            </div>
          </div>

        </div>

      ) : (

        <div className="register">
          <input
            placeholder="Enter your name"
            value={userData.username}
            onChange={handleUsername}
          />
          <button onClick={registerUser}>Connect</button>
        </div>

      )}
    </div>
  );
};

export default ChatRoom;
