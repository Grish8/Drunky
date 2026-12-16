export const SOCKET_EVENTS={JOIN_CONVERSATION:"join_conversation",SEND_MESSAGE:"send_message",NEW_MESSAGE:"new_message",MARK_READ:"mark_read",TYPING_START:"typing_start",TYPING_STOP:"typing_stop",PRESENCE:"presence"} as const;
export interface SocketPayloads {
  join_conversation:{conversationId:string};
  send_message:{conversationId:string;text:string};
  new_message:{id:string;conversationId:string;senderId:string;text:string;createdAt:string};
  typing_start:{conversationId:string};
  typing_stop:{conversationId:string};
}
