interface User {
  name: string;
  username: string;
  invites: number;
  reward: number;
  claimed: boolean;
}

export function exportToCSV(users: User[]) {
  const headers = ['Name', 'Username', 'Invites', 'Reward', 'Claimed'];
  const rows = users.map((user) => [
    user.name,
    user.username,
    user.invites,
    user.reward,
    user.claimed ? 'Yes' : 'No',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => {
          const stringCell = String(cell);
          if (stringCell.includes(',') || stringCell.includes('"') || stringCell.includes('\n')) {
            return `"${stringCell.replace(/"/g, '""')}"`;
          }
          return stringCell;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `AGE-AIRDROP-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
