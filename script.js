/*
  Student Task Manager
  - Vanilla JavaScript SPA
  - localStorage persistence
  - Task create/read/update/delete
  - Filtering, sorting, and progress tracking
*/

(() => {
  "use strict";

  // Storage configuration
  const STORAGE_KEY = "student_task_manager_tasks_v1";

  // App state (kept inside IIFE to avoid global pollution)
  const state = {
    tasks: [],
    activeFilter: "all"
  };

  // Cached DOM references
  const dom = {
    form: document.getElementById("task-form"),
    titleInput: document.getElementById("task-title"),
    deadlineInput: document.getElementById("task-deadline"),
    errorText: document.getElementById("form-error"),
    taskList: document.getElementById("task-list"),
    emptyState: document.getElementById("empty-state"),
    template: document.getElementById("task-card-template"),
    filterButtons: document.querySelectorAll(".btn-filter"),
    clearAllBtn: document.getElementById("clear-all-btn"),
    totalTasks: document.getElementById("total-tasks"),
    completedTasks: document.getElementById("completed-tasks"),
    completionRate: document.getElementById("completion-rate")
  };

  // ---------- Initialization ----------
  document.addEventListener("DOMContentLoaded", init);

  function init() {
    loadTasks();
    bindEvents();
    render();
  }

  function bindEvents() {
    dom.form.addEventListener("submit", handleAddTask);
    dom.taskList.addEventListener("click", handleTaskActions);
    dom.clearAllBtn.addEventListener("click", handleClearAll);

    dom.filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        state.activeFilter = button.dataset.filter;
        updateFilterButtonState();
        renderTasks();
      });
    });
  }

  // ---------- Local Storage ----------
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.tasks = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Failed to load tasks from localStorage:", error);
      state.tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
  }

  // ---------- Task Handlers ----------
  function handleAddTask(event) {
    event.preventDefault();

    const title = dom.titleInput.value.trim();
    const deadline = dom.deadlineInput.value;

    // Validation: title and deadline are required
    if (!title || !deadline) {
      setFormError("Please enter both a task title and deadline date.");
      return;
    }

    const newTask = {
      id: createTaskId(),
      title,
      deadline,
      completed: false,
      createdAt: new Date().toISOString()
    };

    state.tasks.push(newTask);
    sortTasksByDeadline();
    saveTasks();

    // Clear form fields after successful add
    dom.form.reset();
    clearFormError();
    render();
  }

  function handleTaskActions(event) {
    const actionButton = event.target.closest("button");
    if (!actionButton) {
      return;
    }

    const card = actionButton.closest(".task-card");
    if (!card) {
      return;
    }

    const taskId = card.dataset.id;
    if (!taskId) {
      return;
    }

    if (actionButton.classList.contains("btn-complete")) {
      toggleTaskCompletion(taskId);
    } else if (actionButton.classList.contains("btn-delete")) {
      deleteTask(taskId);
    }
  }

  function toggleTaskCompletion(taskId) {
    state.tasks = state.tasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    render();
  }

  function deleteTask(taskId) {
    state.tasks = state.tasks.filter((task) => task.id !== taskId);
    saveTasks();
    render();
  }

  function handleClearAll() {
    if (state.tasks.length === 0) {
      return;
    }

    const confirmed = window.confirm("Are you sure you want to clear all tasks?");
    if (!confirmed) {
      return;
    }

    state.tasks = [];
    saveTasks();
    render();
  }

  // ---------- Rendering ----------
  function render() {
    sortTasksByDeadline();
    renderTasks();
    renderProgress();
    updateFilterButtonState();
  }

  function renderTasks() {
    // Keep the empty-state element, clear all task cards only
    const existingCards = dom.taskList.querySelectorAll(".task-card");
    existingCards.forEach((card) => card.remove());

    const filteredTasks = getFilteredTasks();

    filteredTasks.forEach((task) => {
      const taskNode = buildTaskCard(task);
      dom.taskList.appendChild(taskNode);
    });

    dom.emptyState.classList.toggle("hidden", filteredTasks.length > 0);
  }

  function buildTaskCard(task) {
    const fragment = dom.template.content.cloneNode(true);
    const card = fragment.querySelector(".task-card");
    const title = fragment.querySelector(".task-title");
    const deadline = fragment.querySelector(".deadline");
    const status = fragment.querySelector(".status");
    const completeButton = fragment.querySelector(".btn-complete");

    card.dataset.id = task.id;
    title.textContent = task.title;
    deadline.textContent = `Deadline: ${formatDate(task.deadline)}`;

    if (task.completed) {
      card.classList.add("completed");
      status.textContent = "Completed";
      status.classList.add("status-completed");
      completeButton.textContent = "Undo";
    } else {
      status.textContent = "Pending";
      status.classList.add("status-pending");
      completeButton.textContent = "Complete";
    }

    return card;
  }

  function renderProgress() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((task) => task.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    dom.totalTasks.textContent = String(total);
    dom.completedTasks.textContent = String(completed);
    dom.completionRate.textContent = `${percentage}%`;
  }

  // ---------- Utility ----------
  function getFilteredTasks() {
    if (state.activeFilter === "completed") {
      return state.tasks.filter((task) => task.completed);
    }
    if (state.activeFilter === "pending") {
      return state.tasks.filter((task) => !task.completed);
    }
    return state.tasks;
  }

  function sortTasksByDeadline() {
    state.tasks.sort((a, b) => {
      const aTime = new Date(a.deadline).getTime();
      const bTime = new Date(b.deadline).getTime();
      return aTime - bTime;
    });
  }

  function updateFilterButtonState() {
    dom.filterButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === state.activeFilter);
    });
  }

  function createTaskId() {
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function setFormError(message) {
    dom.errorText.textContent = message;
  }

  function clearFormError() {
    dom.errorText.textContent = "";
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }
})();
