
// ==========================================
// J.A.R.V.I.S - HOLOGRAPHIC AI SYSTEM
// GEMINI + BANKING + VOICE
// ==========================================

// 1. CONFIGURATION

const MODEL = "gemini-2.5-flash","gemini-3.1-flash-lite","gemini-3.5";

let API_KEY = localStorage.getItem("jarvis_key") || "";

let balance = Number(
  localStorage.getItem("jarvis_balance") ?? 10000
);

if (!Number.isFinite(balance) || balance < 0) {
  balance = 10000;
}

let transactions = [];

try {
  transactions = JSON.parse(
    localStorage.getItem("jarvis_transactions") || "[]"
  );

  if (!Array.isArray(transactions)) {
    transactions = [];
  }
} catch {
  transactions = [];
}

const $ = id => document.getElementById(id);

// 2. SYSTEM STATUS

function setStatus(message, online = false) {
  $("brainStatus").textContent =
    "● " + message;

  $("brainStatus").style.color =
    online ? "#9aff8e" : "#ff9d24";

  $("coreStatus").textContent =
    online ? "ALL SYSTEMS OPERATIONAL" : message;
}

// 3. API KEY MANAGEMENT

function saveApiKey() {
  const key = $("apiKey").value.trim();

  if (!key) {
    alert("Enter your Gemini API Key.");
    return;
  }

  API_KEY = key;

  localStorage.setItem("jarvis_key", API_KEY);

  $("apiKey").value = "";

  setStatus("API KEY SAVED", true);

  $("connectionStatus").textContent = "● KEY SAVED";

  addMessage(
    "Gemini API Key saved. I am ready to connect.",
    "bot"
  );
}

function changeApiKey() {
  $("apiKey").value = "";
  $("apiKey").focus();
  alert("Enter your new Gemini API Key and press CONNECT.");
}

$("saveKeyBtn").addEventListener("click", saveApiKey);
$("changeKeyBtn").addEventListener("click", changeApiKey);

// 4. CURRENCY FORMAT

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(amount);
}

// 5. SAVE BANK DATA

function saveBankData() {
  localStorage.setItem(
    "jarvis_balance",
    String(balance)
  );

  localStorage.setItem(
    "jarvis_transactions",
    JSON.stringify(transactions)
  );

  updateBalance();
  renderHistory();
}

// 6. UPDATE BALANCE

function updateBalance() {
  $("balance").textContent = formatMoney(balance);
}

// 7. TRANSACTION

function addTransaction(type, amount) {
  transactions.unshift({
    type,
    amount,
    date: new Date().toLocaleString()
  });

  transactions = transactions.slice(0, 100);

  saveBankData();
}

// 8. DEPOSIT

function depositMoney() {
  const value = prompt("Enter deposit amount in INR:");

  if (value === null || value.trim() === "") return;

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid amount.");
    return;
  }

  const newBalance = Math.round(
    (balance + amount) * 100
  ) / 100;

  if (!Number.isSafeInteger(Math.round(newBalance * 100))) {
    alert("Amount is too large.");
    return;
  }

  balance = newBalance;

  addTransaction("Deposit", amount);

  addMessage(
    "Deposit successful: " + formatMoney(amount),
    "bot"
  );

  speak("Deposit successful.");

}

// 9. WITHDRAW

function withdrawMoney() {
  const value = prompt("Enter withdrawal amount in INR:");

  if (value === null || value.trim() === "") return;

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid amount.");
    return;
  }

  if (amount > balance) {
    alert("Insufficient demo balance.");
    return;
  }

  balance = Math.round(
    (balance - amount) * 100
  ) / 100;

  addTransaction("Withdraw", amount);

  addMessage(
    "Withdrawal successful: " + formatMoney(amount),
    "bot"
  );

  speak("Withdrawal successful.");
}

// 10. HISTORY

function renderHistory() {
  const box = $("transactions");

  box.replaceChildren();

  if (transactions.length === 0) {
    box.textContent = "NO TRANSACTIONS YET";
    return;
  }

  transactions.forEach(item => {
    const row = document.createElement("div");
    row.className = "transaction";

    const details = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = item.type;

    const date = document.createElement("small");
    date.textContent = item.date;

    details.append(title, date);

    const amount = document.createElement("strong");

    const credit = item.type === "Deposit";

    amount.className = credit ? "credit" : "debit";

    amount.textContent =
      (credit ? "+" : "-") + formatMoney(item.amount);

    row.append(details, amount);

    box.appendChild(row);
  });
}

// 11. BANKING BUTTONS

$("depositBtn").addEventListener("click", depositMoney);
$("withdrawBtn").addEventListener("click", withdrawMoney);

$("historyBtn").addEventListener("click", () => {
  $("transactions").scrollIntoView({
    behavior: "smooth"
  });
});

// 12. BANKING AI COMMANDS

function handleBankingCommand(message) {
  const text = message.toLowerCase().trim();

  // Balance

  if (
    /\b(balance|account balance|show money)\b/.test(text)
  ) {
    return "Your current demo account balance is " +
      formatMoney(balance);
  }

  // Transaction history

  if (
    /\b(history|transactions|statement)\b/.test(text)
  ) {
    if (transactions.length === 0) {
      return "There are no transactions yet.";
    }

    return "Recent Transactions:\n" +
      transactions.slice(0, 10).map(item =>
        item.type + " " +
        formatMoney(item.amount) +
        " | " + item.date
      ).join("\n");
  }

  // Deposit

  const depositMatch = text.match(
    /^(?:please\s+)?(?:deposit|add money)\s+(?:rs\.?\s*|rupees?\s*|₹\s*)?(\d+(?:\.\d{1,2})?)\s*$/
  );

  if (depositMatch) {
    const amount = Number(depositMatch[1]);

    if (!Number.isFinite(amount) || amount <= 0) {
      return "Please enter a valid deposit amount.";
    }

    balance = Math.round(
      (balance + amount) * 100
    ) / 100;

    addTransaction("Deposit", amount);

    return "Deposit successful!\nAdded: " +
      formatMoney(amount) +
      "\nNew balance: " + formatMoney(balance);
  }

  // Withdraw

  const withdrawMatch = text.match(
    /^(?:please\s+)?(?:withdraw|take out)\s+(?:rs\.?\s*|rupees?\s*|₹\s*)?(\d+(?:\.\d{1,2})?)\s*$/
  );

  if (withdrawMatch) {
    const amount = Number(withdrawMatch[1]);

    if (!Number.isFinite(amount) || amount <= 0) {
      return "Please enter a valid withdrawal amount.";
    }

    if (amount > balance) {
      return "Insufficient demo account balance.";
    }

    balance = Math.round(
      (balance - amount) * 100
    ) / 100;

    addTransaction("Withdraw", amount);

    return "Withdrawal successful!\nWithdrawn: " +
      formatMoney(amount) +
      "\nRemaining balance: " + formatMoney(balance);
  }

  return null;
}

// 13. CHAT DISPLAY

function addMessage(message, type) {
  const chat = $("chatBox");

  const div = document.createElement("div");

  div.className =
    type === "user" ? "user-message" : "bot-message";

  div.textContent = message;

  chat.appendChild(div);

  chat.scrollTop = chat.scrollHeight;

  return div;
}

// 14. GEMINI AI BRAIN

async function askGemini(message) {
  if (!API_KEY) {
    return "Please connect your Gemini API Key first.";
  }

  setStatus("GEMINI THINKING...");

  const systemPrompt = `
You are J.A.R.V.I.S, a futuristic personal AI assistant.

Your personality:
- Intelligent, polite and professional.
- Speak naturally.
- Answer in Telugu when the user speaks Telugu.
- Answer in English when the user speaks English.

Demo banking information:
Current balance: ${formatMoney(balance)}
Account type: Demo Account

Rules:
- Never claim to access real bank accounts.
- Never claim to transfer real money.
- Never request OTP, PIN, password or card details.
- For banking operations, explain that this is a demo system.
- Do not claim a deposit or withdrawal happened unless the local banking module confirms it.

User message:
${message}
`;

  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    MODEL +
    ":generateContent";

  try {
    const response = await fetch(url, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
      },

      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: systemPrompt }
            ]
          }
        ],

        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || "Gemini API Error"
      );
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n");

    if (!answer) {
      throw new Error("Empty Gemini response.");
    }

    setStatus("AI ENGINE ONLINE", true);

    $("connectionStatus").textContent = "● CONNECTED";

    return answer;

  } catch (error) {
    setStatus("CONNECTION ERROR");

    $("connectionStatus").textContent = "● ERROR";

    return "J.A.R.V.I.S Error: " + error.message;
  }
}

// 15. SEND MESSAGE

let isThinking = false;

async function sendMessage() {
  if (isThinking) return;

  const input = $("userInput");
  const message = input.value.trim();

  if (!message) return;

  input.value = "";

  addMessage(message, "user");

  // Local banking commands first

  const bankReply = handleBankingCommand(message);

  if (bankReply !== null) {
    addMessage(bankReply, "bot");
    speak(bankReply);
    return;
  }

  // Other questions go to Gemini

  isThinking = true;

  const thinking = addMessage(
    "J.A.R.V.I.S is processing your request...",
    "bot"
  );

  $("sendBtn").disabled = true;

  try {
    const reply = await askGemini(message);

    thinking.textContent = reply;

    speak(reply);

  } finally {
    isThinking = false;
    $("sendBtn").disabled = false;
  }
}

// 16. VOICE OUTPUT

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = "en-IN";
  speech.rate = 0.95;
  speech.pitch = 0.9;

  window.speechSynthesis.speak(speech);
}

// 17. VOICE INPUT

function startVoice() {
  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!Recognition) {
    alert("Voice recognition is not supported in this browser.");
    return;
  }

  const recognition = new Recognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  $("voiceStatus").textContent = "● LISTENING";

  recognition.onresult = function(event) {
    const message =
      event.results[0][0].transcript;

    $("userInput").value = message;

    $("voiceStatus").textContent = "● STANDBY";

    sendMessage();
  };

  recognition.onerror = function(event) {
    $("voiceStatus").textContent = "● ERROR";

    addMessage("Voice error: " + event.error, "bot");
  };

  recognition.onend = function() {
    $("voiceStatus").textContent = "● STANDBY";
  };

  try {
    recognition.start();
  } catch (error) {
    $("voiceStatus").textContent = "● STANDBY";
  }
}

// 18. EVENT LISTENERS

$("sendBtn").addEventListener("click", sendMessage);

$("voiceBtn").addEventListener("click", startVoice);

$("userInput").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendMessage();
  }
});

// 19. START SYSTEM

updateBalance();
renderHistory();

if (API_KEY) {
  setStatus("API KEY LOADED", true);
  $("connectionStatus").textContent = "● KEY LOADED";
} else {
  setStatus("WAITING FOR GEMINI KEY");
}

console.log("J.A.R.V.I.S HOLOGRAPHIC SYSTEM READY");
      
