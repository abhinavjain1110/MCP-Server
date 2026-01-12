import React from 'react';
import { useNavigate } from 'react-router-dom';
import AuthPanel from '../components/AuthPanel';

export default function LoginPage({ onSubmit, errorMessage }) {
  const navigate = useNavigate();
  return (
    <AuthPanel
      mode="login"
      onSubmit={(form) => onSubmit(form)}
      onSwitchMode={() => navigate('/signup')}
      errorMessage={errorMessage}
    />
  );
}

