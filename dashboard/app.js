// app.js

// Handle folder creation
document.getElementById('createFolder').addEventListener('click', async function() {
  const folderName = document.getElementById('folderName').value;
  const folderPriority = document.getElementById('folderPriority').value;

  // Validate input
  if (!folderName || !folderPriority) {
    alert('Please provide both a folder name and priority.');
    return;
  }

  // Send a POST request to create the folder
  const response = await fetch('/dashboard/folder', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ folderName, priority: folderPriority })
  });

  const data = await response.json();
  
  if (response.status === 201) {
    alert(`Folder created: ${data.name}`);
    fetchFolders(); // Refresh the folder list after creating
  } else {
    alert(data.message); // Handle error if folder creation fails
  }
});

// Fetch all folders and display them
async function fetchFolders() {
  const response = await fetch('/dashboard');
  const folders = await response.json();

  // Display folders
  const folderList = document.getElementById('folderList');
  folderList.innerHTML = ''; // Clear current list
  folders.forEach(folder => {
    const div = document.createElement('div');
    div.textContent = `Folder: ${folder.name}, Priority: ${folder.priority}`;
    folderList.appendChild(div);
  });
}

// Load folders when the page loads
window.onload = fetchFolders;

