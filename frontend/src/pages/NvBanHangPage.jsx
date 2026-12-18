import AdminPage from './AdminPage';

function NvBanHangPage({ user, onLogout }) {
  return <AdminPage user={user} onLogout={onLogout} mode="nvbanhang" />;
}

export default NvBanHangPage;
