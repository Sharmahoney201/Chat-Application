package com.blog.chatapp.controller;

import com.blog.chatapp.model.Message;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Controller
public class ChatController {

    @Autowired
    private SimpMessagingTemplate simpMessagingTemplate;

    // Thread-safe set of connected users
    private static final Set<String> connectedUsers =
            ConcurrentHashMap.newKeySet();

    @MessageMapping("/message")
    @SendTo("/chatroom/public")
    public Message receiveMessage(@Payload Message message) {

        // When user joins, add to list & broadcast
        if ("JOIN".equals(message.getStatus())) {
            connectedUsers.add(message.getSenderName());

            // 🔥 SEND USER LIST TO ALL CLIENTS
            simpMessagingTemplate.convertAndSend(
                    "/chatroom/users",
                    connectedUsers
            );
        }

        return message;
    }

    @MessageMapping("/private-message")
    public Message recMessage(@Payload Message message) {
        simpMessagingTemplate.convertAndSendToUser(
                message.getReceiverName(),
                "/private",
                message
        );
        return message;
    }
}
