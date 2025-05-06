// app.js
require('./config/db');

// Handle folder creation
document.getElementById('createFolder').addEventListener('click', async function() {
  const folderName = document.getElementById('folderName').value;
  const folderPriority = document.getElementById('folderPriority').value;

  if (!folderName || !folderPriority) {
    alert('Please provide both a folder name and priority.');
    return;
  }

  const response = await fetch('/dashboard/folder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folderName, priority: folderPriority })
  });

  const data = await response.json();

  if (response.status === 201) {
    alert(`Folder created: ${data.name}`);
    fetchFolders(); // Refresh folder list
  } else {
    alert(data.message);
  }
});

// Fetch and display all folders
async function fetchFolders() {
  const response = await fetch('/dashboard');
  const folders = await response.json();

  const folderList = document.getElementById('folderList');
  folderList.innerHTML = '';

  folders.forEach(folder => {
    const div = document.createElement('div');
    div.className = 'folder-item';
    div.innerHTML = `
      <strong>Folder:</strong> ${folder.name} (Priority: ${folder.priority}) 
      <button onclick="deleteFolder(${folder.id})">Delete</button>
      <button onclick="showUpdateForm(${folder.id}, '${folder.name}', ${folder.priority})">Edit</button>
      <button onclick="addFile(${folder.id})">Add File</button>
      <div id="files-${folder.id}"></div>
    `;
    folderList.appendChild(div);
  });
}

// Handle folder deletion
async function deleteFolder(folderId) {
  if (!confirm('Are you sure you want to delete this folder?')) return;

  const response = await fetch(`/dashboard/folder/${folderId}`, {
    method: 'DELETE'
  });

  if (response.ok) {
    alert('Folder deleted.');
    fetchFolders();
  } else {
    alert('Failed to delete folder.');
  }
}

// Show form to update folder
function showUpdateForm(id, currentName, currentPriority) {
  const newName = prompt('Enter new folder name:', currentName);
  const newPriority = prompt('Enter new priority:', currentPriority);

  if (newName && newPriority) {
    updateFolder(id, newName, newPriority);
  }
}

// Update folder details
async function updateFolder(id, name, priority) {
  const response = await fetch(`/dashboard/folder/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, priority })
  });

  if (response.ok) {
    alert('Folder updated.');
    fetchFolders();
  } else {
    alert('Failed to update folder.');
  }
}

// Add a file to a folder (simple simulation)
async function addFile(folderId) {
  const fileName = prompt('Enter file name to add:');
  if (!fileName) return;

  const response = await fetch(`/dashboard/folder/${folderId}/file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName })
  });

  if (response.ok) {
    alert('File added.');
    fetchFolders();
  } else {
    alert('Failed to add file.');
  }
}

// Load folders on page load
window.onload = fetchFolders;
// Handle folder upload
document.getElementById('uploadFolderBtn').addEventListener('click', () => {
  document.getElementById('folderUploader').click();
});

document.getElementById('folderUploader').addEventListener('change', async function(event) {
  const files = event.target.files;
  const formData = new FormData();

  for (let file of files) {
    formData.append('files', file, file.webkitRelativePath);
  }

  const response = await fetch('/dashboard/folder/upload', {
    method: 'POST',
    body: formData
  });

  if (response.ok) {
    alert('Folder uploaded successfully!');
    fetchFolders();
  } else {
    alert('Failed to upload folder.');
  }
});

// Download folder
function downloadFolder(folderId) {
  window.location.href = `/dashboard/folder/${folderId}/download`;
}
