import os
import socket
from flask import Flask, render_template, request, send_from_directory
from flask_socketio import SocketIO, emit
from werkzeug.utils import secure_filename
import time

app = Flask(__name__, static_folder="static", template_folder="templates")
app.config['UPLOAD_FOLDER'] = 'uploads'
socketio = SocketIO(app, cors_allowed_origins="*")

# In-memory message history
messages = []
msg_counter = 0

import threading
import requests

def get_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

def keep_alive():
    """Background thread to ping the server every 14 minutes to prevent sleep."""
    url = "https://lan-chat2.onrender.com"
    while True:
        try:
            # Wait 14 minutes (Render sleeps after 15)
            time.sleep(14 * 60)
            print("KEEP-ALIVE: Pingando o servidor...")
            requests.get(url)
        except Exception as e:
            print(f"KEEP-ALIVE ERROR: {e}")


@app.route('/')
def index():
    return render_template('index.html', server_ip=get_ip())

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return {'status': 'error', 'message': 'No file part'}, 400
    file = request.files['file']
    if file.filename == '':
        return {'status': 'error', 'message': 'No selected file'}, 400
    
    filename = secure_filename(file.filename)
    filename = f"{int(time.time())}_{filename}"
    file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
    
    file_url = f"/uploads/{filename}"
    file_type = "image" if filename.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp')) else "file"
    if filename.lower().endswith(('.mp4', '.webm', '.ogg', '.mov')):
        file_type = "video"
        
    return {'status': 'success', 'url': file_url, 'type': file_type, 'name': file.filename}

@socketio.on('message')
def handle_message(data):
    global msg_counter
    msg_counter += 1
    data['id'] = msg_counter
    messages.append(data)
    if len(messages) > 100:
        messages.pop(0)
    emit('message', data, broadcast=True)

@socketio.on('delete_messages')
def handle_delete(msg_ids):
    global messages
    # Ensure msg_ids is a list
    if not isinstance(msg_ids, list):
        msg_ids = [msg_ids]
    messages = [m for m in messages if m.get('id') not in msg_ids]
    emit('history', messages, broadcast=True)

@socketio.on('get_history')
def handle_history():
    emit('history', messages)

if __name__ == '__main__':
    if not os.path.exists('uploads'):
        os.makedirs('uploads')
    
    # Get port from environment (for Render/Heroku) or use 8080 locally
    port = int(os.environ.get('PORT', 8080))
    ip = get_ip()
    
    print("\n" + "="*30)
    print(" SERVIDOR ONLINE (CLOUD READY) ")
    print(f" ENDERECO LOCAL: http://{ip}:{port}")
    if os.environ.get('PORT'):
        print(" RODANDO NO RENDER.COM ")
    print("="*30 + "\n")
    # Start Keep-Alive thread if running on cloud
    if os.environ.get('PORT'):
        threading.Thread(target=keep_alive, daemon=True).start()
    
    socketio.run(app, host='0.0.0.0', port=port, debug=False)




