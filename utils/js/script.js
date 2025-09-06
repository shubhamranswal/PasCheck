const passwordInput = document.getElementById("password");
const strengthBar = document.getElementById("strengthBar");
const strengthText = document.getElementById("strengthText");
const heatmapDiv = document.getElementById("heatmap");
const togglePlaceholder = document.getElementById("toggle-placeholder");
const toggleMode = document.getElementById("toggleMode");

toggleMode.addEventListener("change", () => {
  document.body.classList.toggle("dark", toggleMode.checked);
  showIcon();
});

// On page load sync checkbox state
toggleMode.checked = document.body.classList.contains("dark");
showIcon();

function showIcon() {
  if (toggleMode.checked) {
    document.getElementById("moon").style.display = "none";
    document.getElementById("sun").style.display = "block";
  } else {
    document.getElementById("sun").style.display = "none";
    document.getElementById("moon").style.display = "block";
  }
}

const checklist = {
  length: document.getElementById("length"),
  uppercase: document.getElementById("uppercase"),
  lowercase: document.getElementById("lowercase"),
  number: document.getElementById("number"),
  symbol: document.getElementById("symbol"),
  common: document.getElementById("common"),
  breach: document.getElementById("breach"),
};

const leetMap = { a: "4", e: "3", i: "1", o: "0", s: "5", t: "7" };

// Accordion behavior: only one FAQ open at a time
document.querySelectorAll(".faq details").forEach((detail) => {
  detail.addEventListener("toggle", () => {
    if (detail.open) {
      document.querySelectorAll(".faq details").forEach((other) => {
        if (other !== detail) other.removeAttribute("open");
      });
    }
  });
});

togglePlaceholder.addEventListener("change", () => {
  renderHeatmap(passwordInput.value);
});

passwordInput.addEventListener("input", () => {
  const pwd = passwordInput.value;
  renderHeatmap(pwd);
  const result = zxcvbn(pwd);
  updateStrength(result.score);
  updateChecklist(pwd);
  checkHIBP(pwd);
});

function updateStrength(score) {
  const colors = ["#f00", "#f90", "#fc3", "#9c3", "#0c0"];
  const labels = ["Very Weak", "Weak", "Fair", "Strong", "Excellent"];
  strengthBar.style.width = `${(score + 1) * 20}%`;
  strengthBar.style.backgroundColor = colors[score];
  strengthText.textContent = `Strength: ${labels[score]}`;
}

function generateLeetVariants(word) {
  return word.toLowerCase().replace(/[aeiost]/g, (c) => leetMap[c] || c);
}

function isCommonPassword(pwd) {
  const lower = pwd.toLowerCase();

  // Direct match
  if (commonPasswords.includes(lower)) return true;

  // Leet-speak match
  const leetVersion = generateLeetVariants(lower);
  if (commonPasswords.includes(leetVersion)) return true;

  // Simple patterns like name+year, admin123, etc.
  if (/^[a-z]{3,}[0-9]{2,}$/.test(lower)) return true;

  return false;
}

function updateChecklist(pwd) {
  toggle(checklist.length, pwd.length >= 12);
  toggle(checklist.uppercase, /[A-Z]/.test(pwd));
  toggle(checklist.lowercase, /[a-z]/.test(pwd));
  toggle(checklist.number, /[0-9]/.test(pwd));
  toggle(checklist.symbol, /[^A-Za-z0-9]/.test(pwd));
  toggle(checklist.common, !isCommonPassword(pwd));
}

function toggle(el, pass) {
  el.className = pass ? "pass" : "fail";
}

// --- HIBP Breach Check ---
async function checkHIBP(pwd) {
  if (!pwd) {
    toggle(checklist.breach, false);
    return;
  }
  const sha1 = await sha1Hash(pwd);
  const prefix = sha1.substring(0, 5);
  const suffix = sha1.substring(5).toUpperCase();

  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
    const text = await res.text();
    const found = text.includes(suffix);
    toggle(checklist.breach, !found);
  } catch (err) {
    console.error("HIBP check failed:", err);
    checklist.breach.className = "neutral";
    checklist.breach.textContent = "Could not check breach";
  }
}

async function sha1Hash(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hash = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function renderHeatmap(pwd) {
  heatmapDiv.innerHTML = "";

  if (!pwd) return;

  const showActual = togglePlaceholder.checked;
  const length = pwd.length;

  // Emoji mapping for strength levels
  const emojiMap = {
    strong: "🛡️",
    neutral: "✅",
    weak: "⚠️",
  };

  // Determine which indices to reveal based on rules
  // First char always hidden => never add 0
  const visibleIndices = new Set();

  if (length >= 5) visibleIndices.add(2); // 3rd char (0-based index 2)
  if (length >= 7) visibleIndices.add(6); // 7th char (0-based index 6)
  if (length >= 10) visibleIndices.add(9); // last char dynamic

  // Analyze password with zxcvbn
  const result = zxcvbn(pwd);
  const sequences = result.sequence;

  // Build char map with actual strength info
  const charMap = Array.from(pwd).map((char, i) => {
    let strength = "neutral";
    if (/[A-Z]/.test(char) || /[^A-Za-z0-9]/.test(char)) {
      strength = "strong";
    } else if (/[0-9]/.test(char)) {
      // digits start as strong but can be downgraded
      strength = "strong";
    } else if (/[a-z]/.test(char)) {
      strength = "neutral";
    } else {
      strength = "weak";
    }
    return { char, strength, index: i, displayChar: char };
  });

  // Only consider these patterns as weak
  const weakPatterns = ["dictionary", "repeat", "sequence"];

  // Mark chars part of weak patterns as weak (override strong)
  sequences.forEach((seq) => {
    if (seq.i != null && seq.j != null && weakPatterns.includes(seq.pattern)) {
      for (let i = seq.i; i <= seq.j; i++) {
        charMap[i].strength = "weak";
      }
    }
  });

  // Mask characters with emojis if not showing actual
  charMap.forEach((c) => {
    if (!showActual) {
      if (c.index === 0) {
        // Always mask first char
        c.displayChar = emojiMap[c.strength];
      } else if (!visibleIndices.has(c.index)) {
        // Mask all except visible chars
        c.displayChar = emojiMap[c.strength];
      }
      // visible chars remain actual
    }
  });

  // Render spans with tooltips
  charMap.forEach(({ displayChar, strength, char }) => {
    const span = document.createElement("span");
    span.className = strength + "-char";
    span.textContent = displayChar;
    span.setAttribute(
      "data-tooltip",
      `Character: ${char} — ${strength} character`
    );
    heatmapDiv.appendChild(span);
  });
}
