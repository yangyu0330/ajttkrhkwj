document.addEventListener("DOMContentLoaded", function () {
  const page = document.querySelector("#page");
  const toggleFormBtn = document.querySelector("#toggleFormBtn");
  const deleteLastBtn = document.querySelector("#deleteLastBtn");
  const memberCount = document.querySelector("#memberCount");
  const formPanel = document.querySelector("#formPanel");
  const memberForm = document.querySelector("#memberForm");
  const cancelFormBtn = document.querySelector("#cancelFormBtn");
  const summaryGrid = document.querySelector("#summaryGrid");
  const detailList = document.querySelector("#detailList");
  const themeBtn = document.querySelector("#themeBtn");
  const MEMBERS_STORAGE_KEY = "lionMembers";
  const FORM_DRAFT_STORAGE_KEY = "memberFormDraft";
  const THEME_STORAGE_KEY = "theme";

  const initialMembers = readInitialMembers();
  let lionMembers = loadSavedMembers(initialMembers);

  applySavedTheme();
  restoreFormDraft();
  renderMembers();

  toggleFormBtn.addEventListener("click", function () {
    formPanel.classList.toggle("is-hidden");
  });

  cancelFormBtn.addEventListener("click", function () {
    closeAndResetForm();
  });

  deleteLastBtn.addEventListener("click", function () {
    if (lionMembers.length === 0) {
      return;
    }

    lionMembers.pop();
    saveMembers();
    renderMembers();
  });

  memberForm.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();

    const newMember = getMemberFromForm();
    const errors = validateMember(newMember);

    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      return;
    }

    lionMembers.push(newMember);
    saveMembers();
    renderMembers();
    closeAndResetForm();
  });

  themeBtn.addEventListener("click", function () {
    page.classList.toggle("dark");

    if (page.classList.contains("dark")) {
      localStorage.setItem(THEME_STORAGE_KEY, "dark");
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, "light");
    }
  });

  memberForm.addEventListener("input", function () {
    saveFormDraft();
  });

  function readInitialMembers() {
    const summaryCards = Array.from(document.querySelectorAll(".summary-card"));

    return summaryCards.map(function (card, index) {
      const id = card.dataset.id;
      const detailCard = document.querySelector('.detail-card[data-id="' + id + '"]');
      const image = card.querySelector(".summary-image");
      const contactItems = Array.from(detailCard.querySelectorAll(".contact-list li")).map(function (item) {
        return item.textContent.trim();
      });
      const websiteLink = detailCard.querySelector(".contact-list a");

      return {
        id: id,
        name: card.querySelector("h3").textContent.trim(),
        part: card.querySelector(".part").textContent.trim(),
        summary: card.querySelector(".one-line").textContent.trim(),
        image: image.getAttribute("src"),
        imageAlt: image.getAttribute("alt"),
        isMine: card.classList.contains("is-mine"),
        club: detailCard.querySelector(".detail-club").textContent.trim(),
        intro: detailCard.querySelector(".detail-block p").textContent.trim(),
        skills: Array.from(detailCard.querySelectorAll(".skill-list li")).map(function (item) {
          return item.textContent.trim();
        }),
        email: getContactValue(contactItems, "Email"),
        phone: getContactValue(contactItems, "Phone"),
        website: websiteLink ? websiteLink.href : "",
        comment: detailCard.querySelector(".detail-block:last-child p").textContent.trim(),
        colorIndex: index + 1
      };
    });
  }

  function getContactValue(items, label) {
    const found = items.find(function (item) {
      return item.indexOf(label + ":") === 0;
    });

    return found ? found.replace(label + ":", "").trim() : "";
  }

  function loadSavedMembers(fallbackMembers) {
    const savedMembers = localStorage.getItem(MEMBERS_STORAGE_KEY);

    if (!savedMembers) {
      return fallbackMembers;
    }

    try {
      const parsedMembers = JSON.parse(savedMembers);
      return Array.isArray(parsedMembers) ? parsedMembers : fallbackMembers;
    } catch (error) {
      return fallbackMembers;
    }
  }

  function saveMembers() {
    localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(lionMembers));
  }

  function renderMembers() {
    summaryGrid.replaceChildren();
    detailList.replaceChildren();

    lionMembers.forEach(function (member, index) {
      summaryGrid.appendChild(createSummaryListItem(member));
      detailList.appendChild(createDetailListItem(member, index));
    });

    memberCount.textContent = "총 " + lionMembers.length + "명";
  }

  function createSummaryListItem(member) {
    const listItem = document.createElement("li");
    const article = document.createElement("article");
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    const badge = document.createElement("span");
    const body = document.createElement("div");
    const name = document.createElement("h3");
    const part = document.createElement("p");
    const summary = document.createElement("p");

    article.className = "summary-card";
    article.dataset.id = member.id;
    if (member.isMine) {
      article.classList.add("is-mine");
    }

    figure.className = "summary-media";
    image.className = "summary-image";
    image.src = member.image;
    image.alt = member.imageAlt || member.name + " 프로필 이미지";
    badge.className = "skill-badge";
    badge.textContent = member.skills[0] || "관심 기술";

    body.className = "summary-body";
    name.textContent = member.name;
    part.className = "part";
    part.textContent = member.part;
    summary.className = "one-line";
    summary.textContent = member.summary;

    figure.append(image, badge);
    body.append(name, part, summary);
    article.append(figure, body);
    listItem.appendChild(article);

    return listItem;
  }

  function createDetailListItem(member, index) {
    const listItem = document.createElement("li");
    const article = document.createElement("article");
    const name = document.createElement("h3");
    const part = document.createElement("p");
    const club = document.createElement("p");

    article.className = "detail-card";
    article.dataset.id = member.id;
    name.textContent = member.name;
    part.className = "detail-part";
    part.textContent = member.part;
    club.className = "detail-club";
    club.textContent = member.club || "LION TRACK";

    article.append(
      name,
      part,
      club,
      createTextBlock("자기소개", member.intro),
      createContactBlock(member),
      createSkillBlock(member.skills),
      createTextBlock("한 마디", member.comment)
    );
    listItem.appendChild(article);

    return listItem;
  }

  function createTextBlock(title, text) {
    const block = document.createElement("div");
    const heading = document.createElement("h4");
    const paragraph = document.createElement("p");

    block.className = "detail-block";
    heading.textContent = title;
    paragraph.textContent = text;

    block.append(heading, paragraph);
    return block;
  }

  function createContactBlock(member) {
    const block = document.createElement("div");
    const heading = document.createElement("h4");
    const list = document.createElement("ul");
    const emailItem = document.createElement("li");
    const phoneItem = document.createElement("li");
    const websiteItem = document.createElement("li");
    const websiteLink = document.createElement("a");

    block.className = "detail-block";
    heading.textContent = "연락처";
    list.className = "contact-list";
    emailItem.textContent = "Email: " + member.email;
    phoneItem.textContent = "Phone: " + member.phone;
    websiteLink.href = member.website;
    websiteLink.target = "_blank";
    websiteLink.rel = "noopener noreferrer";
    websiteLink.textContent = member.website;
    websiteItem.appendChild(websiteLink);

    list.append(emailItem, phoneItem, websiteItem);
    block.append(heading, list);
    return block;
  }

  function createSkillBlock(skills) {
    const block = document.createElement("div");
    const heading = document.createElement("h4");
    const list = document.createElement("ul");

    block.className = "detail-block";
    heading.textContent = "관심 기술";
    list.className = "skill-list";

    skills.forEach(function (skill) {
      const item = document.createElement("li");
      item.textContent = skill;
      list.appendChild(item);
    });

    block.append(heading, list);
    return block;
  }

  function getMemberFromForm() {
    const skills = document.querySelector("#skillsInput").value
      .split(",")
      .map(function (skill) {
        return skill.trim();
      })
      .filter(Boolean);

    return {
      id: "lion-" + Date.now(),
      name: document.querySelector("#nameInput").value.trim(),
      part: document.querySelector("#partInput").value,
      summary: document.querySelector("#summaryInput").value.trim(),
      intro: document.querySelector("#introInput").value.trim(),
      skills: skills,
      email: document.querySelector("#emailInput").value.trim(),
      phone: document.querySelector("#phoneInput").value.trim(),
      website: document.querySelector("#websiteInput").value.trim(),
      comment: document.querySelector("#commentInput").value.trim(),
      club: "LION TRACK",
      isMine: false,
      image: createGeneratedImage(lionMembers.length + 1),
      imageAlt: "새 아기 사자 프로필 이미지"
    };
  }

  function validateMember(member) {
    const errors = {};

    if (!member.name) errors.name = "이름을 입력하세요.";
    if (!member.part) errors.part = "파트를 선택하세요.";
    if (member.skills.length === 0) errors.skills = "관심 기술을 하나 이상 입력하세요.";
    if (!member.summary) errors.summary = "한 줄 소개를 입력하세요.";
    if (!member.intro) errors.intro = "자기소개를 입력하세요.";
    if (!member.email) errors.email = "이메일을 입력하세요.";
    if (member.email && !member.email.includes("@")) errors.email = "이메일 주소에 '@'를 포함해 주세요.";
    if (!member.phone) errors.phone = "전화번호를 입력하세요.";
    if (!member.website) errors.website = "웹사이트 URL을 입력하세요.";
    if (member.website && !isValidUrl(member.website)) errors.website = "URL 형식으로 입력하세요.";
    if (!member.comment) errors.comment = "한 마디를 입력하세요.";

    return errors;
  }

  function isValidUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (error) {
      return false;
    }
  }

  function showErrors(errors) {
    Object.keys(errors).forEach(function (name) {
      const errorElement = document.querySelector('[data-error-for="' + name + '"]');
      if (errorElement) {
        errorElement.textContent = errors[name];
      }
    });
  }

  function clearErrors() {
    document.querySelectorAll(".error-message").forEach(function (errorElement) {
      errorElement.textContent = "";
    });
  }

  function closeAndResetForm() {
    memberForm.reset();
    clearErrors();
    sessionStorage.removeItem(FORM_DRAFT_STORAGE_KEY);
    formPanel.classList.add("is-hidden");
  }

  function saveFormDraft() {
    const formData = new FormData(memberForm);
    const draft = {};

    formData.forEach(function (value, key) {
      draft[key] = value;
    });

    sessionStorage.setItem(FORM_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }

  function restoreFormDraft() {
    const savedDraft = sessionStorage.getItem(FORM_DRAFT_STORAGE_KEY);

    if (!savedDraft) {
      return;
    }

    try {
      const draft = JSON.parse(savedDraft);

      Object.keys(draft).forEach(function (key) {
        const field = memberForm.elements[key];
        if (field) {
          field.value = draft[key];
        }
      });

      if (Object.values(draft).some(Boolean)) {
        formPanel.classList.remove("is-hidden");
      }
    } catch (error) {
      sessionStorage.removeItem(FORM_DRAFT_STORAGE_KEY);
    }
  }

  function createGeneratedImage(number) {
    const colors = [
      ["#e8f3ff", "#3563ff"],
      ["#fff0dc", "#e58a24"],
      ["#f0f7e8", "#3c8f5f"],
      ["#f8eafd", "#8b4ad6"]
    ];
    const pair = colors[number % colors.length];
    const svg = [
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'>",
      "<rect width='640' height='420' fill='" + pair[0] + "'/>",
      "<circle cx='198' cy='158' r='86' fill='" + pair[1] + "' opacity='0.82'/>",
      "<rect x='284' y='116' width='218' height='166' rx='36' fill='" + pair[1] + "' opacity='0.55'/>",
      "<text x='42' y='378' font-family='Arial' font-size='54' font-weight='700' fill='#263243'>LION " + String(number).padStart(2, "0") + "</text>",
      "</svg>"
    ].join("");

    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  function applySavedTheme() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "dark") {
      page.classList.add("dark");
    }
  }
});
