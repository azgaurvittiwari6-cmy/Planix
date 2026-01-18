// DOM Elements
const taskForm = document.getElementById('taskForm');
const pendingTasksContainer = document.getElementById('pendingTasksContainer');
const completedTasksContainer = document.getElementById('completedTasksContainer');
const dayTabs = document.querySelectorAll('.day-tab');
const currentDayTitle = document.getElementById('currentDayTitle');
const taskCount = document.getElementById('taskCount');
const themeToggle = document.getElementById('themeToggle');
const taskDaySelect = document.getElementById('taskDay');
const taskDateInput = document.getElementById('taskDate');

// State
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let activeDay = days[new Date().getDay()];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Set initial active day
    setActiveDay(activeDay);
    
    // Set default values in form
    taskDaySelect.value = activeDay;
    updateDateInput(activeDay);

    // Check theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.textContent = '☀️';
    }

    // Initial render
    renderTasks(activeDay);
    
    // GSAP Entry Animation for Navbar
    gsap.from('.sticky-nav', { y: -100, duration: 0.8, ease: 'power3.out' });
    gsap.from('.task-input-section', { opacity: 0, y: 20, duration: 0.8, delay: 0.3, ease: 'power2.out' });
});

// Event Listeners
dayTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const day = tab.getAttribute('data-day');
        setActiveDay(day);
    });
});

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addTask();
});

themeToggle.addEventListener('click', toggleTheme);

// Listener for containers (delegation)
[pendingTasksContainer, completedTasksContainer].forEach(container => {
    container.addEventListener('click', (e) => {
        const card = e.target.closest('.task-card');
        if (!card) return;
        
        const taskId = card.getAttribute('data-id');

        if (e.target.classList.contains('task-checkbox') || e.target.closest('.task-checkbox')) {
            toggleTaskStatus(taskId);
        } else if (e.target.closest('.btn-delete')) {
            deleteTask(taskId, card);
        } else if (e.target.closest('.btn-edit')) {
            alert('Edit feature coming in Phase 3!');
        }
    });
});

taskDaySelect.addEventListener('change', (e) => {
    updateDateInput(e.target.value);
});


// Core Functions

function getDateOfWeekday(dayName) {
    const today = new Date();
    const currentDayIndex = today.getDay(); // 0-6
    const targetDayIndex = days.indexOf(dayName);
    
    // Calculate difference
    const diff = targetDayIndex - currentDayIndex;
    
    // Create new date
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + diff);
    
    return targetDate.toISOString().split('T')[0];
}

function updateDateInput(dayName) {
    taskDateInput.value = getDateOfWeekday(dayName);
}

function setActiveDay(day) {
    activeDay = day;
    
    // Update Tabs UI
    dayTabs.forEach(tab => {
        if (tab.getAttribute('data-day') === day) {
            tab.classList.add('active');
            gsap.fromTo(tab, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: 'back.out(1.7)' });
        } else {
            tab.classList.remove('active');
        }
    });

    currentDayTitle.textContent = `${day}'s Tasks`;
    
    // Also sync form if user switches tabs (User Experience improvement)
    taskDaySelect.value = day;
    updateDateInput(day);

    renderTasks(day);
}

function addTask() {
    const title = document.getElementById('taskTitle').value;
    const desc = document.getElementById('taskDesc').value;
    const date = document.getElementById('taskDate').value;
    const day = document.getElementById('taskDay').value;

    const newTask = {
        id: Date.now().toString(),
        title,
        desc,
        date,
        day,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveTasks();
    
    taskForm.reset();
    
    // Reset to active day
    taskDaySelect.value = activeDay; 
    updateDateInput(activeDay);

    // If added to active day, re-render
    if (day === activeDay) {
        renderTasks(activeDay);
    } else {
        // Optional: Switch to that day? For now sticking to current view
        console.log('Task added to ' + day);
    }
}

function renderTasks(day) {
    const dayTasks = tasks.filter(t => t.day === day);
    taskCount.textContent = `${dayTasks.length} tasks`;
    
    const pendingTasks = dayTasks.filter(t => !t.completed);
    const completedTasks = dayTasks.filter(t => t.completed);

    // Render Pending
    pendingTasksContainer.innerHTML = '';
    if (pendingTasks.length === 0) {
        pendingTasksContainer.innerHTML = `<p class="empty-message">No pending tasks. You're all caught up!</p>`;
    } else {
        pendingTasks.forEach(task => {
            pendingTasksContainer.appendChild(createTaskElement(task));
        });
    }

    // Render Completed
    completedTasksContainer.innerHTML = '';
    if (completedTasks.length === 0) {
        completedTasksContainer.innerHTML = `<p class="empty-message">No completed tasks yet.</p>`;
    } else {
        completedTasks.forEach(task => {
            completedTasksContainer.appendChild(createTaskElement(task));
        });
    }

    // GSAP Stagger Entry (Targeting both columns)
    gsap.from('.task-card', { 
        y: 20, 
        opacity: 0, 
        duration: 0.4, 
        stagger: 0.05, 
        ease: 'power1.out',
        clearProps: 'all' 
    });
}

function createTaskElement(task) {
    const card = document.createElement('div');
    card.className = `task-card ${task.completed ? 'task-completed' : ''}`;
    card.setAttribute('data-id', task.id);
    
    const isOverdue = !task.completed && new Date(task.date) < new Date(new Date().setHours(0,0,0,0));
    const dateDisplay = isOverdue 
        ? `<span class="task-alert">Overdue: ${task.date}</span>` 
        : `<span>Due: ${task.date}</span>`;

    card.innerHTML = `
        <div class="task-checkbox-container">
            <div class="task-checkbox ${task.completed ? 'completed' : ''}" role="checkbox" aria-checked="${task.completed}"></div>
        </div>
        <div class="task-content">
            <div class="task-title">${task.title}</div>
            ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ''}
            <div class="task-meta">
                ${dateDisplay}
            </div>
        </div>
        <div class="task-actions">
            <button class="action-btn btn-edit" title="Edit">✏️</button>
            <button class="action-btn btn-delete" title="Delete">🗑️</button>
        </div>
    `;
    return card;
}

function toggleTaskStatus(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        saveTasks();
        renderTasks(activeDay);
    }
}

function deleteTask(id, cardElement) {
    gsap.to(cardElement, {
        x: 50,
        opacity: 0,
        height: 0,
        marginBottom: 0,
        padding: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            renderTasks(activeDay);
        }
    });
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.body.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('theme', newTheme);
    
    gsap.fromTo(themeToggle, { rotate: 0 }, { rotate: 360, duration: 0.5 });
}
