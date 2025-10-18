const form = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoDate = document.getElementById("todo-date");
const todoList = document.getElementById("todo-list");
const filter = document.getElementById("filter");
const deleteAll = document.getElementById("delete-all");
const notif = document.getElementById("successNotif");
const notifMessage = document.getElementById("notifMessage");
const searchInput = document.getElementById("searchInput");

let modalOverlay;
let todos = JSON.parse(localStorage.getItem("todos")) || [];
let searchQuery = "";

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();
  const date = todoDate.value || "No due date";

  if (!text) return showNotification("⚠️ Please enter a to-do task!", false);

  todos.push({
    id: Date.now(),
    text,
    date,
    completed: false,
    subtasks: [],
    expanded: false
  });

  saveAndRender();
  form.reset();
  showNotification("✅ Task added successfully");
});

deleteAll.addEventListener("click", () => {
  openModalConfirm("Delete All Tasks", () => {
    todos = [];
    saveAndRender();
    showNotification("🗑️ All tasks cleared successfully");
  });
});

function openModalConfirm(title, onConfirm, withInput = false, defaultValue = "") {
  closeModal();
  modalOverlay = document.createElement("div");
  modalOverlay.className = "custom-modal";
  modalOverlay.innerHTML = `
    <div class="modal-content">
      <h3>${title}</h3>
      ${withInput
        ? `<input type="text" id="modalInput" placeholder="Type here..." value="${defaultValue}">`
        : `<p>Are you sure you want to proceed? This action cannot be undone.</p>`}
      <div class="modal-buttons">
        <button id="modalCancel">CANCEL</button>
        <button id="modalOk" class="${withInput ? 'blue' : 'red'}">${withInput ? 'CONFIRM' : 'DELETE'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modalOverlay);

  document.getElementById("modalCancel").addEventListener("click", closeModal);
  document.getElementById("modalOk").addEventListener("click", () => {
    const inputValue = withInput ? document.getElementById("modalInput").value.trim() : null;
    onConfirm(inputValue);
    closeModal();
  });
}

function closeModal() {
  if (modalOverlay) modalOverlay.remove();
}

function toggleComplete(id) {
  todos = todos.map(todo =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveAndRender();
  showNotification("✅ Task status updated");
}

function deleteTodo(id) {
  openModalConfirm("Delete this Task?", () => {
    todos = todos.filter(todo => todo.id !== id);
    saveAndRender();
    showNotification("🗑️ Task deleted successfully");
  });
}

function editTodo(id) {
  const todo = todos.find(t => t.id === id);
  openModalConfirm("Edit Task:", (newText) => {
    if (!newText) return;
    todo.text = newText;
    saveAndRender();
    showNotification("✏️ Task updated successfully");
  }, true, todo.text);
}

function toggleExpand(id) {
  const todo = todos.find(t => t.id === id);
  todo.expanded = !todo.expanded;
  saveAndRender();
}

function addSubtask(taskId) {
  openModalConfirm("Add a subtask:", (subText) => {
    if (!subText) return;
    const todo = todos.find(t => t.id === taskId);
    todo.subtasks.push({ id: Date.now(), text: subText, completed: false });
    todo.expanded = true;
    saveAndRender();
    showNotification("➕ Subtask added");
  }, true);
}

function editSubtask(taskId, subId) {
  const todo = todos.find(t => t.id === taskId);
  const sub = todo.subtasks.find(s => s.id === subId);
  openModalConfirm("Edit subtask:", (newText) => {
    if (!newText) return;
    sub.text = newText;
    saveAndRender();
    showNotification("✏️ Subtask updated");
  }, true, sub.text);
}

function deleteSubtask(taskId, subId) {
  openModalConfirm("Delete this subtask?", () => {
    const todo = todos.find(t => t.id === taskId);
    todo.subtasks = todo.subtasks.filter(s => s.id !== subId);
    saveAndRender();
    showNotification("🗑️ Subtask deleted");
  });
}

function toggleSubtask(taskId, subId) {
  const todo = todos.find(t => t.id === taskId);
  todo.subtasks = todo.subtasks.map(sub =>
    sub.id === subId ? { ...sub, completed: !sub.completed } : sub
  );
  saveAndRender();
}

function render() {
  todoList.innerHTML = "";
  
  let filtered = todos.filter(todo => {
    if (filter.value === "completed") return todo.completed;
    if (filter.value === "pending") return !todo.completed;
    return true;
  });

  if (searchQuery.trim() !== "") {
    filtered = filtered.filter(todo =>
      todo.text.toLowerCase().includes(searchQuery) ||
      todo.subtasks.some(sub => sub.text.toLowerCase().includes(searchQuery))
    );
  }

  if (filtered.length === 0) {
    todoList.innerHTML = `<tr><td colspan="4" class="empty">No tasks found</td></tr>`;
  } else {
    filtered.forEach(todo => {
      const tr = document.createElement("tr");
      tr.className = todo.completed ? "completed" : "";

      const subtaskHTML = todo.expanded && todo.subtasks.length
        ? `
        <ul class="subtask-list">
          ${todo.subtasks.map(sub => `
            <li class="${sub.completed ? "done" : ""}">
              <span>${sub.text}</span>
              <div class="sub-actions">
                <button onclick="toggleSubtask(${todo.id}, ${sub.id})">${sub.completed ? "↩" : "✔"}</button>
                <button onclick="editSubtask(${todo.id}, ${sub.id})">✎</button>
                <button onclick="deleteSubtask(${todo.id}, ${sub.id})">🗑</button>
              </div>
            </li>`).join("")}
        </ul>` : "";

      const dateDisplay =
        todo.date === "No due date"
          ? `<span class="no-date">No due date</span>`
          : todo.date;

      tr.innerHTML = `
        <td>
          <div class="task-header">
            <button class="expand-btn ${todo.expanded ? "active" : ""}" onclick="toggleExpand(${todo.id})">
              <svg xmlns="http://www.w3.org/2000/svg" class="expand-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 6 15 12 9 18"></polyline>
              </svg>
            </button>

            <div class="task-title-wrapper" title="${todo.text}">
              <span class="task-title">${todo.text}</span>
              ${todo.subtasks.length > 0 ? `<span class="subtask-badge">${todo.subtasks.length}</span>` : ""}
            </div>
          </div>
          ${subtaskHTML}
        </td>
        <td>${dateDisplay}</td>
        <td>${todo.completed ? "✅ Done" : "⏳ Pending"}</td>
        <td class="action-col">
          <button class="actions-btn complete" onclick="toggleComplete(${todo.id})" title="Complete">✔</button>
          <button class="actions-btn edit" onclick="editTodo(${todo.id})" title="Edit">✎</button>
          <button class="actions-btn subtask" onclick="addSubtask(${todo.id})" title="Add Subtask">➕</button>
          <button class="actions-btn delete" onclick="deleteTodo(${todo.id})" title="Delete">✖</button>
        </td>
      `;
      todoList.appendChild(tr);
    });
  }

  updateStats();
}

function updateStats() {
  const total = todos.length;
  const completed = todos.filter(t => t.completed).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.getElementById("total").textContent = total;
  document.getElementById("completed").textContent = completed;
  document.getElementById("pending").textContent = pending;
  document.getElementById("progress").textContent = `${progress}%`;

  const progressFill = document.getElementById("progress-fill");
  if (progressFill) progressFill.style.width = `${progress}%`;

  deleteAll.style.display = total === 0 ? "none" : "inline-block";
}

function saveAndRender() {
  localStorage.setItem("todos", JSON.stringify(todos));
  render();
}

function showNotification(message, success = true) {
  notifMessage.textContent = message;
  notif.classList.remove("success", "error");
  notif.classList.add(success ? "success" : "error", "show");  
  setTimeout(() => notif.classList.remove("show"), 2500);
}


filter.addEventListener("change", render);

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase();
    render();
  });
}

render();
