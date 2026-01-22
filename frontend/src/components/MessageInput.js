import React from 'react';
import '../styles/MessageInput.css';

const MessageInput = ({ message, onInputChange, onSubmit }) => {
  return (
    <form className="message-input-container" onSubmit={onSubmit}>
      <input
        type="text"
        value={message}
        onChange={onInputChange}
        placeholder="Type a message..."
        className="message-input"
        maxLength={500}
      />
      <button type="submit" className="send-button" disabled={!message.trim()}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </form>
  );
};

export default MessageInput;
