# app.py
# Imports
import os
import base64
import cv2
import numpy as np
import json
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from deepface import DeepFace

# --- App Setup ---
app = Flask(__name__)
CORS(app)  # Cross-Origin Resource Sharing ke liye

# --- Mock Database and Session Management ---
# Production mein, yeh Redis ya database mein hoga
active_sessions = {}
# Structure: { 'id_number': { 'active': True, 'simultaneous_attempt': False } }

# Mock Database Path
DB_PATH = "database"

# --- Helper Function ---
def capture_frame_from_base64(base64_string):
    """Converts base64 image data to an OpenCV-readable numpy array."""
    try:
        # Extract base64 data
        img_data = base64_string.split(',')[1]
        img_bytes = base64.b64decode(img_data)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        # Decode image
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        # Save temp file for DeepFace verification
        temp_img_path = "temp_capture.jpg"
        cv2.imwrite(temp_img_path, frame)
        return temp_img_path
    except Exception as e:
        print(f"Error decoding base64 string: {e}")
        return None

# --- API Endpoints ---

@app.route('/')
def index():
    """Serves the main HTML page."""
    return render_template('index.html')

@app.route('/verify', methods=['POST'])
def verify_identity():
    """
    Main verification endpoint.
    Handles ID lookup, session check, and face verification.
    """
    data = request.json
    id_number = data.get('id_number')
    base64_image = data.get('image_data')

    if not id_number or not base64_image:
        return jsonify({"error": "Missing ID number or image data"}), 400

    # --- 1. Check Mock Database ---
    user_db_path = os.path.join(DB_PATH, id_number)
    db_photo_path = os.path.join(user_db_path, "photo.jpg")
    db_details_path = os.path.join(user_db_path, "details.json")

    if not os.path.exists(db_photo_path) or not os.path.exists(db_details_path):
        return jsonify({"error": "ID not found in database"}), 404

    # --- 2. Security: Single Session & Simultaneous Access Check ---
    if id_number in active_sessions and active_sessions[id_number]['active']:
        # Flag the active session about the simultaneous attempt
        active_sessions[id_number]['simultaneous_attempt'] = True
        # Block this new attempt
        return jsonify({"error": "Simultaneous access detected. This attempt has been blocked."}), 403

    # --- 3. Capture and Prepare Images ---
    captured_img_path = capture_frame_from_base64(base64_image)
    if not captured_img_path:
        return jsonify({"error": "Invalid image data"}), 400

    # --- 4. AI Face Verification ---
    try:
        # Use a robust model like 'ArcFace' or 'VGG-Face'
        # 'distance' 0 = exact match. Higher distance = less similar.
        # ArcFace threshold is ~0.68. We'll use a stricter one.
        result = DeepFace.verify(
            img1_path=db_photo_path,
            img2_path=captured_img_path,
            model_name='ArcFace',
            enforce_detection=True # Ensures a face is found
        )
        
        # Clean up temp file
        os.remove(captured_img_path)

        # --- 5. Check Threshold ---
        # User requested 85-95% similarity.
        # In DeepFace distance, lower is better. 0.0 is 100% match.
        # A distance < 0.4 is generally a very strong match (approx 90%+ similarity)
        # We set our threshold based on distance, not similarity percentage.
        VERIFICATION_THRESHOLD = 0.40 
        
        if result.get("verified") and result.get("distance") <= VERIFICATION_THRESHOLD:
            # Match Confirmed!
            
            # Load user details
            with open(db_details_path, 'r') as f:
                user_details = json.load(f)

            # Start the secure session
            active_sessions[id_number] = {'active': True, 'simultaneous_attempt': False}

            return jsonify({
                "success": True,
                "message": "Card found and face match confirmed.",
                "user_details": user_details
            }), 200
        else:
            # Face did not match
            return jsonify({"error": "Face verification failed. No match."}), 401

    except ValueError as ve:
        # Handles "Face could not be detected"
        os.remove(captured_img_path)
        return jsonify({"error": f"AI Error: {str(ve)}. (Maybe no face or multiple faces detected)"}), 400
    except Exception as e:
        if os.path.exists(captured_img_path):
            os.remove(captured_img_path)
        print(f"Internal Server Error: {e}")
        return jsonify({"error": f"Internal Server Error: {e}"}), 500

@app.route('/check_status', methods=['POST'])
def check_status():
    """
    Frontend calls this endpoint during an active session
    to check for simultaneous access alerts.
    """
    data = request.json
    id_number = data.get('id_number')

    if id_number in active_sessions and active_sessions[id_number]['simultaneous_attempt']:
        # Reset the flag after notifying
        active_sessions[id_number]['simultaneous_attempt'] = False
        return jsonify({"alert": "Warning: Someone is trying to access your details simultaneously!"}), 200
    
    return jsonify({"alert": None}), 200

@app.route('/logout', methods=['POST'])
def logout():
    """Ends the secure session."""
    data = request.json
    id_number = data.get('id_number')

    if id_number in active_sessions:
        del active_sessions[id_number]
        print(f"Session terminated for {id_number}")
    
    return jsonify({"success": True, "message": "Session terminated"}), 200

# --- Run the App ---
if __name__ == '__main__':
    # For production, use Gunicorn/uWSGI behind Nginx with SSL (HTTPS)
    app.run(debug=True, port=5000)