import { supabase } from './lib/supabase';
import { signup, login, logout, getAuthUser, isAuthenticated } from './lib/auth';
import { formatNumber } from './utils/format';
import { exportToCSV } from './utils/csv';

interface User {
  id: string;
  name: string;
  username: string;
  invites: number;
  reward: number;
  claimed: boolean;
  created_at: string;
  updated_at: string;
}

let usersData: User[] = [];

function switchPage(pageName: string) {
  const pages = document.querySelectorAll('.page');
  pages.forEach((page) => page.classList.remove('active'));

  const page = document.getElementById(pageName);
  if (page) page.classList.add('active');
}

function showError(message: string, pageId = 'error') {
  const errorDiv = document.getElementById(pageId);
  if (errorDiv) {
    errorDiv.innerHTML = `<div class="error">${escapeHtml(message)}</div>`;
    setTimeout(() => {
      errorDiv.innerHTML = '';
    }, 5000);
  }
}

function showSuccess(message: string, pageId = 'error') {
  const errorDiv = document.getElementById(pageId);
  if (errorDiv) {
    errorDiv.innerHTML = `<div class="success">${escapeHtml(message)}</div>`;
    setTimeout(() => {
      errorDiv.innerHTML = '';
    }, 3000);
  }
}

async function handleLogin(e: Event) {
  e.preventDefault();

  const email = (document.getElementById('loginEmail') as HTMLInputElement).value;
  const password = (document.getElementById('loginPassword') as HTMLInputElement).value;

  const result = await login(email, password);

  if (result.success) {
    loadDashboard();
  } else {
    showError(result.error, 'loginError');
  }
}

async function handleSignup(e: Event) {
  e.preventDefault();

  const name = (document.getElementById('signupName') as HTMLInputElement).value;
  const email = (document.getElementById('signupEmail') as HTMLInputElement).value;
  const password = (document.getElementById('signupPassword') as HTMLInputElement).value;

  if (password.length < 6) {
    showError('Password must be at least 6 characters', 'signupError');
    return;
  }

  const result = await signup(email, password, name);

  if (result.success) {
    showSuccess('Account created! Logging in...');
    setTimeout(() => {
      handleLogin(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        })
      );
    }, 1000);
  } else {
    showError(result.error, 'signupError');
  }
}

function handleLogout() {
  logout();
  switchPage('loginPage');
  (document.getElementById('loginForm') as HTMLFormElement).reset();
}

function loadDashboard() {
  const user = getAuthUser();
  if (user) {
    const adminName = document.getElementById('adminName');
    if (adminName) adminName.textContent = user.name;
  }
  switchPage('dashboardPage');
  loadUsers();
}

async function loadUsers() {
  const usersList = document.getElementById('usersList');
  if (!usersList) return;

  usersList.innerHTML = '<div class="empty-state"><div class="loader"></div></div>';

  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    usersData = (data || []) as User[];
    renderUsers(usersData);
    updateStats();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load users';
    showError(message);
    if (usersList) {
      usersList.innerHTML = '<div class="empty-state">Failed to load users</div>';
    }
  }
}

function renderUsers(users: User[]) {
  const usersList = document.getElementById('usersList');
  if (!usersList) return;

  if (users.length === 0) {
    usersList.innerHTML = '<div class="empty-state">No users found</div>';
    return;
  }

  usersList.innerHTML = users
    .map(
      (user) => `
    <div class="user-row">
      <div>
        <div class="user-name">${escapeHtml(user.name)}</div>
        <div class="user-username">@${escapeHtml(user.username)}</div>
      </div>
      <div>${user.invites}</div>
      <div class="reward-value">${formatNumber(user.reward)}</div>
      <div>
        <span class="badge ${user.claimed ? 'badge-claimed' : 'badge-pending'}">
          ${user.claimed ? 'Claimed' : 'Pending'}
        </span>
      </div>
      <div class="actions">
        <button class="btn-secondary btn-sm" onclick="openEditModal('${user.id}')">Edit</button>
        <button class="btn-danger btn-sm" onclick="deleteUser('${user.id}')">Delete</button>
      </div>
    </div>
  `
    )
    .join('');
}

function updateStats() {
  const totalUsers = usersData.length;
  const totalRewards = usersData.reduce((sum, u) => sum + u.reward, 0);
  const totalClaimed = usersData.filter((u) => u.claimed).length;
  const totalPending = totalUsers - totalClaimed;

  const stats = {
    totalUsers: document.getElementById('totalUsers'),
    totalRewards: document.getElementById('totalRewards'),
    totalClaimed: document.getElementById('totalClaimed'),
    totalPending: document.getElementById('totalPending'),
  };

  if (stats.totalUsers) stats.totalUsers.textContent = formatNumber(totalUsers);
  if (stats.totalRewards) stats.totalRewards.textContent = formatNumber(totalRewards);
  if (stats.totalClaimed) stats.totalClaimed.textContent = formatNumber(totalClaimed);
  if (stats.totalPending) stats.totalPending.textContent = formatNumber(totalPending);
}

function openEditModal(userId: string) {
  const user = usersData.find((u) => u.id === userId);
  if (!user) return;

  (document.getElementById('editUserId') as HTMLInputElement).value = user.id;
  (document.getElementById('editName') as HTMLInputElement).value = user.name;
  (document.getElementById('editUsername') as HTMLInputElement).value = user.username;
  (document.getElementById('editInvites') as HTMLInputElement).value = String(user.invites);
  (document.getElementById('editReward') as HTMLInputElement).value = String(user.reward);
  (document.getElementById('editClaimed') as HTMLSelectElement).value = String(user.claimed);

  const modal = document.getElementById('editModal');
  if (modal) modal.classList.add('active');
}

function closeEditModal() {
  const modal = document.getElementById('editModal');
  if (modal) modal.classList.remove('active');
}

function closeAddModal() {
  const modal = document.getElementById('addModal');
  if (modal) modal.classList.remove('active');
  (document.getElementById('addForm') as HTMLFormElement).reset();
}

async function handleEditSubmit(e: Event) {
  e.preventDefault();

  const userId = (document.getElementById('editUserId') as HTMLInputElement).value;
  const name = (document.getElementById('editName') as HTMLInputElement).value;
  const username = (document.getElementById('editUsername') as HTMLInputElement).value;
  const invites = parseInt((document.getElementById('editInvites') as HTMLInputElement).value);
  const reward = parseInt((document.getElementById('editReward') as HTMLInputElement).value);
  const claimed = (document.getElementById('editClaimed') as HTMLSelectElement).value === 'true';

  try {
    const { error } = await supabase
      .from('users')
      .update({
        name,
        username,
        invites,
        reward,
        claimed,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw error;

    closeEditModal();
    showSuccess('User updated successfully');
    loadUsers();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update user';
    showError(message);
  }
}

async function handleAddSubmit(e: Event) {
  e.preventDefault();

  const name = (document.getElementById('addName') as HTMLInputElement).value;
  const username = (document.getElementById('addUsername') as HTMLInputElement).value;
  const invites = parseInt((document.getElementById('addInvites') as HTMLInputElement).value);
  const reward = parseInt((document.getElementById('addReward') as HTMLInputElement).value);

  try {
    const { error } = await supabase.from('users').insert([
      {
        name,
        username,
        invites,
        reward,
        claimed: false,
      },
    ]);

    if (error) throw error;

    closeAddModal();
    showSuccess('User added successfully');
    loadUsers();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to add user';
    showError(message);
  }
}

async function deleteUser(userId: string) {
  if (!confirm('Are you sure you want to delete this user?')) return;

  try {
    const { error } = await supabase.from('users').delete().eq('id', userId);

    if (error) throw error;

    showSuccess('User deleted successfully');
    loadUsers();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete user';
    showError(message);
  }
}

function escapeHtml(text: string): string {
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function switchToSignup() {
  switchPage('signupPage');
  (document.getElementById('loginForm') as HTMLFormElement).reset();
  const loginError = document.getElementById('loginError');
  if (loginError) loginError.innerHTML = '';
}

function switchToLogin() {
  switchPage('loginPage');
  (document.getElementById('signupForm') as HTMLFormElement).reset();
  const signupError = document.getElementById('signupError');
  if (signupError) signupError.innerHTML = '';
}

document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
document.getElementById('signupForm')?.addEventListener('submit', handleSignup);
document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
document.getElementById('exportBtn')?.addEventListener('click', () => {
  exportToCSV(usersData);
});
document.getElementById('refreshBtn')?.addEventListener('click', loadUsers);
document.getElementById('addUserBtn')?.addEventListener('click', () => {
  const modal = document.getElementById('addModal');
  if (modal) modal.classList.add('active');
});
document.getElementById('editForm')?.addEventListener('submit', handleEditSubmit);
document.getElementById('addForm')?.addEventListener('submit', handleAddSubmit);

if (isAuthenticated()) {
  loadDashboard();
} else {
  switchPage('loginPage');
}
