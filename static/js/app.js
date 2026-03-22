const socket = io();
const chatContainer = document.getElementById('chat-container');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const attachBtn = document.getElementById('attach-btn');
const fileInput = document.getElementById('file-input');
const loginOverlay = document.getElementById('login-overlay');
const loginBtn = document.getElementById('login-btn');
const usernameInput = document.getElementById('username-input');

let currentUser = localStorage.getItem('chatNickname') || '';

// Initialize Lucide icons
lucide.createIcons();

// Login Logic
if (currentUser) {
    loginOverlay.style.display = 'none';
    socket.emit('get_history');
}

loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
        currentUser = username;
        localStorage.setItem('chatNickname', username);
        loginOverlay.style.display = 'none';
        
        // Ensure socket is connected
        if (socket.disconnected) socket.connect();
        socket.emit('get_history');
    }
});


// Auto-expand textarea
messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Send Message
function sendMessage() {
    const text = messageInput.value.trim();
    if (text && currentUser) {
        const msgData = {
            user: currentUser,
            text: text,
            type: 'text',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        socket.emit('message', msgData);
        messageInput.value = '';
        messageInput.style.height = 'auto';
    }
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Handle History
socket.on('history', (messages) => {
    chatContainer.innerHTML = '';
    messages.forEach(appendMessage);
});

// In-app Notification Sound (WhatsApp-like Pop)
const POP_SOUND = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YTdvT18AZmZmgYKBgoKEhYWGh4eHiIiIiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYw==');

// Receive Message
socket.on('message', (data) => {
    appendMessage(data);
    
    if (data.user !== currentUser) {
        // Play WhatsApp-like sound if app is open/focused
        POP_SOUND.play().catch(e => console.log('Bloqueio de áudio:', e));

        // Option 1: Native Android App Bridge (for system tray notification)
        if (window.Android && window.Android.sendNotification) {
            window.Android.sendNotification(`Nova mensagem de ${data.user}`, data.text || 'Arquivo enviado');
        } 
        // Option 2: Browser PWA Notification
        else if (Notification.permission === 'granted') {
            new Notification(`Nova mensagem de ${data.user}`, {
                body: data.text || 'Arquivo enviado',
                icon: '/static/icon.svg'
            });
        }
    }
});



let selectedIds = new Set();
const selectionBar = document.getElementById('selection-bar');
const selectedCount = document.getElementById('selected-count');
const cancelSelectionBtn = document.getElementById('cancel-selection');
const shareSelectedBtn = document.getElementById('share-selected');
const deleteSelectedBtn = document.getElementById('delete-selected');

function updateSelectionUI() {
    const count = selectedIds.size;
    if (count > 0) {
        selectionBar.classList.add('active');
        selectedCount.innerText = `${count} selecionado${count > 1 ? 's' : ''}`;
    } else {
        selectionBar.classList.remove('active');
    }
}

function clearSelection() {
    selectedIds.clear();
    document.querySelectorAll('.message.selected').forEach(m => m.classList.remove('selected'));
    updateSelectionUI();
}

cancelSelectionBtn.addEventListener('click', clearSelection);

deleteSelectedBtn.addEventListener('click', () => {
    socket.emit('delete_messages', Array.from(selectedIds));
    clearSelection();
});

shareSelectedBtn.addEventListener('click', () => {
    if (selectedIds.size === 1) {
        const id = Array.from(selectedIds)[0];
        const msg = chatContainer.querySelector(`[data-id="${id}"]`);
        const text = msg.querySelector('.msg-content').innerText;
        const media = msg.querySelector('.media-content img, .media-content video, .media-content a');
        
        if (media) {
            let url, name;
            if (media.tagName === 'IMG' || media.tagName === 'VIDEO') {
                url = media.src;
                name = url.split('/').pop();
            } else {
                url = media.href;
                name = media.getAttribute('download') || url.split('/').pop();
            }
            shareMessage({ text, url, name });
            return;
        }
    }

    const messagesToShare = [];
    selectedIds.forEach(id => {
        const msg = chatContainer.querySelector(`[data-id="${id}"]`);
        if (msg) {
            const sender = msg.querySelector('.sender-name').innerText;
            const text = msg.querySelector('.msg-content').innerText;
            messagesToShare.push(`${sender}: ${text}`);
        }
    });
    
    if (messagesToShare.length > 0) {
        shareMessage({ text: messagesToShare.join('\n') });
    }
});


// Append Message to UI
function appendMessage(data) {
    const isSent = data.user === currentUser;
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isSent ? 'msg-sent' : 'msg-received'}`;
    msgDiv.dataset.id = data.id;
    
    let content = `
        <div class="sender-name">${data.user}</div>
        <div class="msg-content">${data.text || ''}</div>
    `;

    if (data.type === 'image') {
        content += `<div class="media-content"><img src="${data.url}" alt="Image" onclick="showFullImage('${data.url}')"></div>`;
    } else if (data.type === 'video') {
        content += `<div class="media-content"><video src="${data.url}" controls></video></div>`;
    } else if (data.type === 'file') {
        content += `<div class="media-content"><a href="${data.url}" class="media-file" download="${data.name}"><i data-lucide="file"></i><span>${data.name}</span></a></div>`;
    }

    content += `<div class="msg-time">${data.time}</div>`;
    msgDiv.innerHTML = content;

    // Selection Logic (Click and Long Press)
    let longPressTimer;
    
    msgDiv.addEventListener('mousedown', startPress);
    msgDiv.addEventListener('touchstart', startPress);
    msgDiv.addEventListener('mouseup', endPress);
    msgDiv.addEventListener('touchend', endPress);
    msgDiv.addEventListener('click', toggleSelect);

    function startPress() {
        longPressTimer = setTimeout(() => {
            if (!selectedIds.has(data.id)) {
                msgDiv.classList.add('selected');
                selectedIds.add(data.id);
                updateSelectionUI();
            }
        }, 500); 
    }

    function endPress() {
        clearTimeout(longPressTimer);
    }

    function toggleSelect(e) {
        if (selectedIds.size > 0) {
            if (selectedIds.has(data.id)) {
                selectedIds.delete(data.id);
                msgDiv.classList.remove('selected');
            } else {
                selectedIds.add(data.id);
                msgDiv.classList.add('selected');
            }
            updateSelectionUI();
        }
    }

    chatContainer.appendChild(msgDiv);
    lucide.createIcons();
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Share Message
async function shareMessage(data) {
    // Android App Native File Share (Single File)
    if (data.url && window.Android && window.Android.shareFile) {
        const fullUrl = data.url.startsWith('http') ? data.url : window.location.origin + data.url;
        window.Android.shareFile(fullUrl, data.name || 'arquivo');
        return;
    }

    const shareText = `${data.text || ''} ${data.url ? window.location.origin + data.url : ''}`;
    
    // Android App Native Share (Text)
    if (window.Android && window.Android.shareText) {
        window.Android.shareText(shareText.trim());
        return;
    }

    try {
        if (navigator.share) {
            await navigator.share({
                title: 'LAN Chat',
                text: data.text,
                url: data.url ? window.location.origin + data.url : window.location.href
            });
        } else {
            await navigator.clipboard.writeText(shareText.trim());
            alert('Copiado para a área de transferência!');
        }
    } catch (err) {}
}




window.logoutUser = () => {
    // Clear local identification
    localStorage.removeItem('chatNickname');
    currentUser = null;
    
    // Disconnect socket for safety
    if (socket) socket.disconnect();
    
    // Show login screen again without reloading
    const loginOverlay = document.getElementById('login-overlay');
    const usernameInput = document.getElementById('username-input');
    
    if (loginOverlay) {
        loginOverlay.style.display = 'grid';
        if (usernameInput) {
            usernameInput.value = '';
            usernameInput.focus();
        }
    }
    
    // Clean chat UI
    chatContainer.innerHTML = '';
};




const logoutBtn = document.getElementById('logout-btn');
const exitBtn = document.getElementById('exit-btn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.logoutUser();
    });
}

if (exitBtn) {
    exitBtn.addEventListener('click', () => {
        if (window.Android && window.Android.exitApp) {
            window.Android.exitApp();
        } else {
            alert("Use o botão de fechar do navegador.");
        }
    });
}




// File Upload
attachBtn.addEventListener('click', () => fileInput.click());


fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            
            if (result.status === 'success') {
                const msgData = {
                    user: currentUser,
                    text: '',
                    type: result.type,
                    url: result.url,
                    name: result.name,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                socket.emit('message', msgData);
            }
        } catch (error) {
            console.error('Erro no upload:', error);
            alert('Falha ao enviar arquivo.');
        }
        fileInput.value = '';
    }
});

// Full Screen Image
window.showFullImage = (url) => {
    const overlay = document.getElementById('image-overlay');
    const fullImg = document.getElementById('full-image');
    fullImg.src = url;
    overlay.style.display = 'grid';
};

// Request Notification Permission
if (window.Notification && Notification.permission !== 'granted') {
    Notification.requestPermission();
}

// Connection Status
socket.on('connect', () => {
    document.getElementById('connection-status').innerText = 'Online';
    document.querySelector('.dot').style.background = '#10b981';
    document.querySelector('.dot').style.boxShadow = '0 0 8px #10b981';
});

socket.on('disconnect', () => {
    document.getElementById('connection-status').innerText = 'Reconectando...';
    document.querySelector('.dot').style.background = '#ef4444';
    document.querySelector('.dot').style.boxShadow = '0 0 8px #ef4444';
});
