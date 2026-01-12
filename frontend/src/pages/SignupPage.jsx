import React from 'react';
import { useNavigate } from 'react-router-dom';
import AuthPanel from '../components/AuthPanel';

export default function SignupPage({ onSubmit, errorMessage }) {
  const navigate = useNavigate();
  return (
    <AuthPanel
      mode="signup"
      onSubmit={(form) => onSubmit(form)}
      onSwitchMode={() => navigate('/login')}
      errorMessage={errorMessage}
    />
  );
}

