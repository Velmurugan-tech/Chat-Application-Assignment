import React from 'react';
import '../styles/UserList.css';

const UserList = ({ onlineUsers, currentUsername }) => {
  return (
    <div className="user-list">
      <div className="user-list-header">
        <h3>Online Users</h3>
        <span className="user-count">{onlineUsers.length}</span>
      </div>
      <div className="user-list-content">
        {onlineUsers.length === 0 ? (
          <p className="no-users">No users online</p>
        ) : (
          onlineUsers.map((user, index) => (
            <div
              key={index}
              className={`user-item ${user === currentUsername ? 'current-user' : ''}`}
            >
              <span className="user-indicator">●</span>
              <span className="user-name">{user}</span>
              {user === currentUsername && <span className="you-badge">(You)</span>}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UserList;
