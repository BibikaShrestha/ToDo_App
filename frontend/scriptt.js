class SimpleTodoApp {
  constructor() {
    this.tasks = JSON.parse(localStorage.getItem("simpleTodoTasks")) || [];
    this.currentView = "all";
    this.currentFilter = "all";
    this.viewMode = "list";
    this.currentEditId = null;

    this.initializeElements();
    this.bindEvents();
    this.loadSampleData();
    this.renderTasks();
    this.updateStats();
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

  openModal(task = null) {
    this.currentEditId = task ? task.id : null;

    if (task) {
      document.getElementById("taskTitle").value = task.title;
      document.getElementById("taskDescription").value = task.description || "";
      document.getElementById("taskDueDate").value = task.dueDate || "";
      document.getElementById("taskPriority").value = task.priority || "medium";
    } else {
      this.taskForm.reset();
    }

    this.taskModal.classList.add("active");
    document.getElementById("taskTitle").focus();
  }

  closeModal() {
    this.taskModal.classList.remove("active");
    this.currentEditId = null;
    this.taskForm.reset();
  }

  saveTask(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const dueDate = document.getElementById("taskDueDate").value;
    const priority = document.getElementById("taskPriority").value;

    if (!title) return;

    if (this.currentEditId) {
      // Edit existing task
      const taskIndex = this.tasks.findIndex(
        (t) => t.id === this.currentEditId
      );
      if (taskIndex !== -1) {
        this.tasks[taskIndex] = {
          ...this.tasks[taskIndex],
          title,
          description,
          dueDate,
          priority,
          updatedAt: new Date().toISOString(),
        };
      }
    } else {
      // Add new task
      const newTask = {
        id: Date.now().toString(),
        title,
        description,
        dueDate,
        priority,
        completed: false,
        category: "personal",
        createdAt: new Date().toISOString(),
      };
      this.tasks.unshift(newTask);
    }

    this.saveTasks();
    this.renderTasks();
    this.updateStats();
    this.closeModal();
  }

  addQuickTask() {
    const title = this.quickTaskInput.value.trim();
    if (!title) return;

    const newTask = {
      id: Date.now().toString(),
      title: title,
      completed: false,
      priority: "medium",
      category: "personal",
      createdAt: new Date().toISOString(),
      dueDate: new Date().toISOString().split("T")[0],
    };

    this.tasks.unshift(newTask);
    this.quickTaskInput.value = "";
    this.saveTasks();
    this.renderTasks();
    this.updateStats();
  }

  switchView(view, element) {
    this.currentView = view;

    // Update active nav item
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.remove("active");
    });
    element.classList.add("active");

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
    event.target.closest(".filter-option").classList.add("active");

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

  toggleTask(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.saveTasks();
      this.renderTasks();
      this.updateStats();
    }
  }

  deleteTask(id) {
    if (confirm("Are you sure you want to delete this task?")) {
      this.tasks = this.tasks.filter((t) => t.id !== id);
      this.saveTasks();
      this.renderTasks();
      this.updateStats();
    }
  }

  editTask(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      this.openModal(task);
    }
  }

  getFilteredTasks() {
    let filtered = this.tasks;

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
        filtered = filtered.filter((t) => t.priority === "high");
        break;
    }

    // Apply priority filter
    if (this.currentFilter !== "all") {
      filtered = filtered.filter((t) => t.priority === this.currentFilter);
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
                    <div class="task-item ${
                      task.completed ? "completed" : ""
                    } ${task.priority}-priority">
                        <div class="task-checkbox ${
                          task.completed ? "checked" : ""
                        }" onclick="app.toggleTask('${task.id}')">
                            ${task.completed ? "✓" : ""}
                        </div>
                        <div class="task-content">
                            <div class="task-title ${
                              task.completed ? "completed" : ""
                            }">${this.escapeHtml(task.title)}</div>
                            ${
                              task.description
                                ? `<div style="font-size: 14px; color: #64748b; margin-top: 4px;">${this.escapeHtml(
                                    task.description
                                  )}</div>`
                                : ""
                            }
                            <div class="task-meta">
                                <span class="task-priority priority-${
                                  task.priority
                                }">${this.getPriorityText(task.priority)}</span>
                                <span class="task-category">${this.getCategoryText(
                                  task.category
                                )}</span>
                                ${
                                  task.dueDate
                                    ? `<span>📅 ${this.formatDate(
                                        task.dueDate
                                      )}</span>`
                                    : ""
                                }
                                <span>Created ${this.formatDate(
                                  task.createdAt
                                )}</span>
                            </div>
                        </div>
                        <div class="task-actions">
                            <button class="task-action-btn edit-btn" onclick="app.editTask('${
                              task.id
                            }')" title="Edit">
                                ✏️
                            </button>
                            <button class="task-action-btn delete-btn" onclick="app.deleteTask('${
                              task.id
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
    const highPriority = this.tasks.filter((t) => t.priority === "high").length;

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
      high: "High",
      medium: "Medium",
      low: "Low",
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
    const date = new Date(dateString);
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
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  saveTasks() {
    localStorage.setItem("simpleTodoTasks", JSON.stringify(this.tasks));
  }

  loadSampleData() {
    if (this.tasks.length === 0) {
      const sampleTasks = [
        {
          id: "1",
          title: "Complete project presentation for client meeting",
          description: "Prepare slides, gather data, and practice presentation",
          completed: false,
          priority: "high",
          category: "work",
          createdAt: new Date().toISOString(),
          dueDate: new Date().toISOString().split("T")[0],
        },
        {
          id: "2",
          title: "Buy groceries for the week",
          description: "Milk, bread, eggs, vegetables, and fruits",
          completed: true,
          priority: "medium",
          category: "personal",
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          dueDate: new Date().toISOString().split("T")[0],
        },
        {
          id: "3",
          title: "Exercise for 30 minutes",
          description: "Morning workout routine - cardio and strength training",
          completed: false,
          priority: "medium",
          category: "health",
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          dueDate: new Date().toISOString().split("T")[0],
        },
        {
          id: "4",
          title: "Review and respond to emails",
          description: "Check inbox and reply to important messages",
          completed: false,
          priority: "low",
          category: "work",
          createdAt: new Date(Date.now() - 259200000).toISOString(),
          dueDate: new Date().toISOString().split("T")[0],
        },
        {
          id: "5",
          title: "Plan weekend activities with family",
          description: "Research fun activities and make reservations",
          completed: false,
          priority: "low",
          category: "personal",
          createdAt: new Date(Date.now() - 345600000).toISOString(),
          dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
        },
      ];

      this.tasks = sampleTasks;
      this.saveTasks();
    }
  }
}

// Initialize the app
const app = new SimpleTodoApp();
