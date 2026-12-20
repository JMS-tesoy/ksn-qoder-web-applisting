import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hasActiveAgentAccess } from '../lib/account';
import { AgentAccessRequired } from './AgentAccessRequired';

export function AgentRouteGate() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate replace state={{ from: pathname }} to="/login" />;
  if (!hasActiveAgentAccess(user)) return <AgentAccessRequired />;
  return <Outlet />;
}
