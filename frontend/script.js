const API_URL = "http://localhost:3000/api/todo";

class SimpleTodoApp {
  constructor() {
    this.tasks = [];
    this.currentView = "all";
    this.currentFilter = "all";
    this.viewMode = "list";
    this.currentEditId = null;

    this.initializeElements();
    this.bindEvents();
    this.fetchTasks();
  }

  initializeElements() {
    this.quickTaskInput = document.getElementById("quickTaskInput");
    this.tasksContainer = document.getElementById("tasksContainer");
    this.emptyState = document.getElementById("emptyState");
    this.pageTitle = document.getElementById("pageTitle");
    this.pageSubtitle = document.getElementById("pageSubtitle");
    this.sectionTitle = document.getElementById("sectionTitle");
    this.taskModal = document.getElementById("taskModal");
    this.taskForm = document.getElementById("taskForm");
  }

  bindEvents() {
    // Quick add input enter key
    this.quickTaskInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        this.addQuickTask();
      }
    });

    // Form submission
    this.taskForm.addEventListener("submit", (e) => this.saveTask(e));

    // Close modal on backdrop click
    this.taskModal.addEventListener("click", (e) => {
      if (e.target === this.taskModal) {
        this.closeModal();
      }
    });

    // Escape key to close modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeModal();
      }
    });
  }

  // fetch all tasks
  async fetchTasks() {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      this.tasks = data.task || [];
      this.renderTasks();
      this.updateStats();
    } catch (err) {
      console.error("Error fetching tasks:", err);
    }
  }

  openModal(task = null) {
    this.currentEditId = task ? task._id : null;

    if (task) {
      document.getElementById("taskTitle").value = task.task || "";
      document.getElementById("taskDescription").value = task.description || "";
      document.getElementById("taskDueDate").value = task.dueDate || "";
      document.getElementById("taskPriority").value = task.priority || "Medium";
    } else {
      this.taskForm.reset();
      document.getElementById("taskPriority").value = "Medium";
    }

    this.taskModal.style.display = "block";
    document.getElementById("taskTitle").focus();
  }

  closeModal() {
    this.taskModal.style.display = "none";
    this.currentEditId = null;
    this.taskForm.reset();
  }

  async saveTask(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const dueDate = document.getElementById("taskDueDate").value;
    const priority = document.getElementById("taskPriority").value;

    if (!title) return;

    try {
      if (this.currentEditId) {
        // Edit existing task
        await fetch(`${API_URL}/${this.currentEditId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ task: title, description, dueDate, priority }),
        });
      } else {
        // Add new task
        await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ task: title, description, dueDate, priority }),
        });
      }

      this.closeModal();
      this.fetchTasks();
    } catch (err) {
      console.error("Error saving task:", err);
    }
  }

  async addQuickTask() {
    const title = this.quickTaskInput.value.trim();
    if (!title) return;

    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: title,
          description: "",
          dueDate: new Date().toISOString().split("T")[0],
          priority: "Medium",
          category: "personal",
        }),
      });

      this.quickTaskInput.value = "";
      this.fetchTasks();
    } catch (err) {
      console.error("Error adding task:", err);
    }
  }

  switchView(view, element) {
    this.currentView = view;

    // Update active nav item
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.remove("active");
    });
    if (element) element.classList.add("active");

    // Update page title and subtitle
    const viewTitles = {
      all: {
        title: "All Tasks",
        subtitle: "Manage all your tasks in one place",
      },
      today: {
        title: "Today's Tasks",
        subtitle: "Focus on what needs to be done today",
      },
      pending: {
        title: "Pending Tasks",
        subtitle: "Tasks that need your attention",
      },
      completed: {
        title: "Completed Tasks",
        subtitle: "Great job! Here's what you've accomplished",
      },
      "high-priority": {
        title: "High Priority Tasks",
        subtitle: "Important tasks that need immediate attention",
      },
    };

    const viewInfo = viewTitles[view] || viewTitles.all;
    this.pageTitle.textContent = viewInfo.title;
    this.pageSubtitle.textContent = viewInfo.subtitle;
    this.sectionTitle.textContent = viewInfo.title;

    this.renderTasks();
  }

  setFilter(filter) {
    this.currentFilter = filter;

    // Update active filter
    document.querySelectorAll(".filter-option").forEach((option) => {
      option.classList.remove("active");
    });

    // Find and activate the clicked filter
    const filterOptions = document.querySelectorAll(".filter-option");
    filterOptions.forEach((option) => {
      if (
        option.textContent.includes(
          filter.charAt(0).toUpperCase() + filter.slice(1)
        )
      ) {
        option.classList.add("active");
      }
    });

    this.renderTasks();
  }

  setViewMode(mode) {
    this.viewMode = mode;

    // Update active view button
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.classList.remove("active");
    });
    event.target.classList.add("active");

    this.renderTasks();
  }

  async toggleTask(id, currentCompleted) {
    try {
      await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !currentCompleted }),
      });
      this.fetchTasks();
    } catch (err) {
      console.error("Error toggling task:", err);
    }
  }

  async deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;
    try {
      await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      this.fetchTasks();
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  }

  editTask(id) {
    const task = this.tasks.find((t) => t._id === id);
    if (task) {
      this.openModal(task);
    }
  }

  getFilteredTasks() {
    let filtered = [...this.tasks];

    // Apply view filter
    switch (this.currentView) {
      case "today":
        const today = new Date().toISOString().split("T")[0];
        filtered = filtered.filter((t) => t.dueDate === today);
        break;
      case "pending":
        filtered = filtered.filter((t) => !t.completed);
        break;
      case "completed":
        filtered = filtered.filter((t) => t.completed);
        break;
      case "high-priority":
        filtered = filtered.filter((t) => t.priority === "High");
        break;
    }

    // Apply priority filter
    if (this.currentFilter !== "all") {
      filtered = filtered.filter(
        (t) =>
          (t.priority || "").toLowerCase() === this.currentFilter.toLowerCase()
      );
    }

    return filtered;
  }

  renderTasks() {
    const filteredTasks = this.getFilteredTasks();

    if (filteredTasks.length === 0) {
      this.tasksContainer.style.display = "none";
      this.emptyState.style.display = "flex";
      return;
    }

    this.tasksContainer.style.display = "flex";
    this.emptyState.style.display = "none";

    this.tasksContainer.innerHTML = filteredTasks
      .map(
        (task) => `
          <div class="task-item ${task.completed ? "completed" : ""} ${(
          task.priority || "Medium"
        ).toLowerCase()}-priority">
            <div class="task-checkbox ${
              task.completed ? "checked" : ""
            }" onclick="app.toggleTask('${task._id}', ${task.completed})">
              ${task.completed ? "✓" : ""}
            </div>
            <div class="task-content">
              <div class="task-title ${
                task.completed ? "completed" : ""
              }">${this.escapeHtml(task.task)}</div>
              ${
                task.description
                  ? `<div class="task-desc">${this.escapeHtml(
                      task.description
                    )}</div>`
                  : ""
              }
              <div class="task-meta">
                <span class="task-priority priority-${(
                  task.priority || "Medium"
                ).toLowerCase()}">${this.getPriorityText(task.priority)}</span>
                <span class="task-category">${this.getCategoryText(
                  task.category
                )}</span>
                ${
                  task.dueDate
                    ? `<span>📅 ${this.formatDate(task.dueDate)}</span>`
                    : ""
                }
                ${
                  task.createdAt
                    ? `<span>Created ${this.formatDate(task.createdAt)}</span>`
                    : ""
                }
              </div>
            </div>
            <div class="task-actions">
              <button class="task-action-btn edit-btn" onclick="app.editTask('${
                task._id
              }')" title="Edit">
                ✏️
              </button>
              <button class="task-action-btn delete-btn" onclick="app.deleteTask('${
                task._id
              }')" title="Delete">
                🗑️
              </button>
            </div>
          </div>
        `
      )
      .join("");
  }

  updateStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const highPriority = this.tasks.filter((t) => t.priority === "High").length;

    const today = new Date().toISOString().split("T")[0];
    const todayTasks = this.tasks.filter((t) => t.dueDate === today).length;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("doneTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("progressPercent").textContent = `${progress}%`;

    // Update navigation counts
    document.getElementById("allCount").textContent = total;
    document.getElementById("todayCount").textContent = todayTasks;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("highPriorityCount").textContent = highPriority;
  }

  getPriorityText(priority) {
    const priorities = {
      High: "High",
      Medium: "Medium",
      Low: "Low",
    };
    return priorities[priority] || "Medium";
  }

  getCategoryText(category) {
    const categories = {
      work: "Work",
      personal: "Personal",
      study: "Study",
      health: "Health",
      other: "Other",
    };
    return categories[category] || "Personal";
  }

  formatDate(dateString) {
    if (!dateString) return "No date";

    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid date";

      const now = new Date();
      const diffTime = Math.abs(now - date);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) return "today";
      if (diffDays === 2) return "yesterday";
      if (diffDays <= 7) return `${diffDays} days ago`;

      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return "Invalid date";
    }
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize the app
const app = new SimpleTodoApp();
window.app = app;
