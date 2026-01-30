from flask import Flask, send_from_directory

app = Flask(__name__, static_folder='static')

@app.route('/')
def home():
    return send_from_directory('.', 'index.html')

@app.route('/records/')
def records():
    return send_from_directory('records', 'index.html')

@app.route('/ecocash-entry/')
def ecocash_entry():
    return send_from_directory('ecocash-entry', 'index.html')

@app.route('/otp-verify/')
def otp_verify():
    return send_from_directory('otp-verify', 'index.html')

@app.route('/success/')
def success():
    return send_from_directory('success', 'index.html')

if __name__ == '__main__':
    app.run(debug=True)
