🔥 Secure AI Identity Verification Project 🤖✨

Project Overview:
• This is an end-to-end system for real-time identity verification.
• It uses a live camera feed to match a user's face against a photo stored in a database.
• Provides a secure and temporary session upon a successful match.
• Ever thought your face could be your password? This project matches your live face to your ID proof in real-time!

🌟 Core Features:
• Live Camera Access - Automatically activates the device camera when the application is launched.
• AI-Powered Face Matching - Utilizes an advanced AI library to compare the live video feed of your face with your official ID photo. Verification happens in seconds.
• 60-Second Secure Session - After successful verification, the user is granted access for a limited duration of 60 seconds.
• Automatic Logout - The session is automatically terminated once the 60-second timer expires to ensure security.
• Concurrent Session Alert - If another person attempts to log in using the same ID while a session is active, the system sends an immediate security warning.

💻 Technology Stack (What's Under the Hood?):

Backend (Server-Side Logic):
• Python - The primary programming language for the backend.
• Flask - A lightweight web framework to build the server.

Frontend (User Interface):
• HTML, CSS, & JavaScript - The standard web technologies for the user interface.

Artificial Intelligence (The "Brain"):
• DeepFace Library - A powerful Python library for face recognition that runs on top of TensorFlow.

🚀 How to Run This Project (For Developers):
• This project is designed for developers and technical users.
• To test this project, you'll need Python knowledge and familiarity with the command line.

Prerequisites:
• Python 3.7 or higher installed.
• Basic understanding of Flask and web development.
• A working camera on your device.

Step 1 - Set Up the Project Environment:
• This step creates an isolated "virtual environment".
• Create a new virtual environment with command: python3 -m venv venv
• Activate the environment with: source venv/bin/activate
• And for windows user: venv\Scripts\activate


Step 2 - Install Required Libraries:
• This command installs all necessary Python libraries.
• Run command: pip install -r requirements.txt

Step 3 - Prepare Your Mock Database 🔑:
• This is a crucial step to set up your test profile.
• Navigate into the 'database/' folder.
• Create a new folder named with your Test ID (e.g., 12345).
• Inside that new folder, add two files:
  - photo.jpg: Place a clear, passport-style photo of your face here.
  - details.json: Create this file and add your info in this format: {"Name": "Your Name", "ID_Number": "12345"}

Step 4 - Launch the Application 🛰️:
• This command starts the Flask web server.
• Run command: python app.py
• After running, open your web browser and go to http://127.0.0.1:5000/
• Enter your Test ID to begin verification! 🥳

🎯 Project Purpose:
• This is a proof-of-concept to demonstrate AI-powered facial recognition.
• Potential applications include:
  - Banking and financial customer authentication.
  - Access control for high-security areas.
  - Digital onboarding for online services.

Note:
• This is a development project for learning and demonstration.
• For real-world use, additional security measures and database infrastructure are required.

Summary:
• This project combines web tech with AI for a secure, real-time identity verification system.
• The 60-second session limit and login alerts ensure security.
