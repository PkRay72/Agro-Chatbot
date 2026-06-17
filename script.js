// script.js

const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const loadingIndicator = document.getElementById('loadingIndicator');

// 👇 Paste your Gemini API key here (get one free at https://aistudio.google.com/app/apikey)
const GEMINI_API_KEY = 'AIzaSyDMJptRSRYfnNts9vqGVaKephcHlad393U';

const systemInstructionText = `You are AgroBot, an expert assistant specialized in farming and agriculture. Provide concise, practical advice on crop management, soil health, pests, irrigation, fertilization, livestock, and sustainable practices. Ask clarifying questions if needed and prefer actionable guidance. Keep responses under 100 words. Always reply in the same language the user writes in. If the user writes in Hindi reply in Hindi, if in English reply in English, and so on for all languages.`;

// Keeps chat history for multi-turn conversation
const conversationHistory = [];

async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    appendMessage(message, 'user-message');
    userInput.value = '';

    // Show loading spinner
    loadingIndicator.style.display = 'flex';
    sendBtn.disabled = true;

    // Add to history
    conversationHistory.push({ role: 'user', parts: [{ text: message }] });

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    // System instruction properly passed — this was the main bug
                    system_instruction: {
                        parts: [{ text: systemInstructionText }]
                    },
                    contents: conversationHistory
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.candidates || data.candidates.length === 0) {
            const errMsg = data.error?.message || 'कोई उत्तर नहीं मिला। कृपया पुनः प्रयास करें।';
            appendMessage('⚠️ ' + errMsg, 'bot-message');
            conversationHistory.pop(); // remove failed message from history
            return;
        }

        const botResponse = data.candidates[0].content.parts[0].text;

        // Add bot reply to history
        conversationHistory.push({ role: 'model', parts: [{ text: botResponse }] });

        appendMessage(botResponse, 'bot-message');

    } catch (error) {
        console.error('Error:', error);
        appendMessage('⚠️ कुछ गलत हो गया। कृपया अपना इंटरनेट कनेक्शन जाँचें और पुनः प्रयास करें।', 'bot-message');
        conversationHistory.pop();
    } finally {
        loadingIndicator.style.display = 'none';
        sendBtn.disabled = false;
    }
}

function appendMessage(text, className) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', className);
    messageElement.textContent = text;
    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Called by suggestion chips in index.html — was missing before
function suggestTopic(topic) {
    userInput.value = topic;
    sendMessage();
}

// Clear button — had no listener before
clearBtn.addEventListener('click', () => {
    userInput.value = '';
    userInput.focus();
});

sendBtn.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
