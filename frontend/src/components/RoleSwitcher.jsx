import React from 'react';
import './RoleSwitcher.css';

export default function RoleSwitcher({ currentUser, onSwitchUser }) {
  return (
    <div className="role-switcher-wrapper">
      <button className="role-switcher" onClick={onSwitchUser}>
        身份: {currentUser.name} ({currentUser.role}) [切换]
      </button>
    </div>
  );
}
