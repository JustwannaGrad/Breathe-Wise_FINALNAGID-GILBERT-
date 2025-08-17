(function(){
  'use strict';

  // DOM Elements
  const elements = {
    themeToggle: document.getElementById('themeToggle'),
    trendChart: document.getElementById('trendChart'),
    trendTabs: document.querySelectorAll('.trend-tab'),
    sensorCards: document.querySelectorAll('.sensor-card'),
    logoutBtn: document.querySelector('.logout-btn'),
    userMenuBtn: document.getElementById('userMenuBtn'),
    userDropdown: document.getElementById('userDropdown'),
    editProfileBtn: document.getElementById('editProfileBtn'),
    changePasswordBtn: document.getElementById('changePasswordBtn'),
    userTableBody: document.getElementById('userTableBody')
  };

  // Chart instances
  let trendChartInstance = null;

  // Current active parameter for trend chart
  let activeParameter = 'co2';

  // Modal state
  let isModalOpen = false;

  // Mock data for charts
  const mockData = {
    co2: [800, 820, 850, 870, 890, 850, 830, 810, 800, 820, 840, 860],
    voc: [280, 290, 305, 320, 310, 300, 290, 285, 280, 290, 300, 305],
    pm25: [5.2, 5.8, 6.1, 6.8, 7.0, 6.9, 6.5, 6.2, 5.9, 6.1, 6.5, 7.0],
    temp: [2.1, 2.0, 1.9, 1.8, 1.9, 2.0, 2.1, 2.2, 2.1, 2.0, 1.9, 1.9],
    hum: [52, 53, 54, 55, 54, 53, 52, 53, 54, 55, 54, 54]
  };

  const timeLabels = ['12 AM', '3 AM', '6 AM', '9 AM', '12 PM', '3 PM', '6 PM', '9 PM', '12 AM', '3 AM', '6 AM', '9 AM'];

  // Initialize the application
  function init() {
    setupThemeToggle();
    setupTrendTabs();
    setupLogout();
    setupSensorCards();
    setupUserMenu();
    setupUserManagement();
    setupCharts();
    updateSensorValues();
    startDataUpdates();
    
    // Ensure dashboard view is active by default
    switchView('dashboard');
  }

  // Theme toggle functionality
  function setupThemeToggle() {
    elements.themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', newTheme);
      document.querySelector('.app-layout').setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
      
      // Update charts for new theme
      if (trendChartInstance) {
        trendChartInstance.destroy();
        setupTrendChart();
      }
    });

    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.querySelector('.app-layout').setAttribute('data-theme', savedTheme);
  }

  // Trend tabs functionality
  function setupTrendTabs() {
    elements.trendTabs.forEach(tab => {
      if (tab.classList.contains('dropdown')) return;
      
      tab.addEventListener('click', () => {
        // Remove active class from all tabs
        elements.trendTabs.forEach(t => t.classList.remove('active'));
        
        // Add active class to clicked tab
        tab.classList.add('active');
        
        // Update active parameter and chart
        activeParameter = tab.dataset.parameter;
        updateTrendChart();
      });
    });
  }



  // Logout functionality
  function setupLogout() {
    if (elements.logoutBtn) {
      elements.logoutBtn.addEventListener('click', () => {
        // Show confirmation dialog
        if (confirm('Are you sure you want to log out?')) {
          // Clear any stored data
          localStorage.clear();
          // Redirect to login page or show logout message
          alert('You have been logged out successfully.');
          // You can redirect to a login page here if needed
          // window.location.href = '/login';
        }
      });
    }
  }

  // Setup sensor cards with click functionality
  function setupSensorCards() {
    elements.sensorCards.forEach(card => {
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => {
        if (!isModalOpen) {
          expandSensorCard(card);
        }
      });
    });
  }

  // Expand sensor card to elevated state
  function expandSensorCard(card) {
    isModalOpen = true;
    
    // Add close button to the card
    const closeBtn = document.createElement('button');
    closeBtn.className = 'sensor-close';
    closeBtn.innerHTML = '×';
    closeBtn.setAttribute('aria-label', 'Close elevated view');
    
    // Add additional info to the elevated card
    const additionalInfo = document.createElement('div');
    additionalInfo.className = 'elevated-info';
    additionalInfo.innerHTML = `
      <div class="info-item">
        <span class="info-label">Last Updated:</span>
        <span class="info-value">${new Date().toLocaleTimeString()}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Status:</span>
        <span class="info-value">${card.querySelector('.sensor-status')?.textContent || 'Normal'}</span>
      </div>
    `;
    
    // Add close button and info to card
    card.appendChild(closeBtn);
    card.appendChild(additionalInfo);
    
    // Elevate the card
    card.classList.add('elevated');
    
    // Show overlay
    const overlay = document.getElementById('sensorOverlay');
    overlay.classList.add('active');
    
    // Setup close functionality
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      collapseSensorCard(card);
    });
    
    // Close on overlay click
    overlay.addEventListener('click', () => {
      collapseSensorCard(card);
    });
    
    // Close on Escape key
    document.addEventListener('keydown', handleEscapeKey);
  }

  // Collapse sensor card back to normal state
  function collapseSensorCard(card) {
    isModalOpen = false;
    
    // Remove elevated class to return to normal
    card.classList.remove('elevated');
    
    // Hide overlay
    const overlay = document.getElementById('sensorOverlay');
    overlay.classList.remove('active');
    
    // Remove close button and additional info
    const closeBtn = card.querySelector('.sensor-close');
    const additionalInfo = card.querySelector('.elevated-info');
    if (closeBtn) {
      closeBtn.remove();
    }
    if (additionalInfo) {
      additionalInfo.remove();
    }
    
    // Remove event listener
    document.removeEventListener('keydown', handleEscapeKey);
  }

  // Handle escape key
  function handleEscapeKey(e) {
    if (e.key === 'Escape' && isModalOpen) {
      const expandedCard = document.querySelector('.sensor-card.elevated');
      if (expandedCard) {
        collapseSensorCard(expandedCard);
      }
    }
  }



  // Setup charts
  function setupCharts() {
    setupTrendChart();
  }

  // Setup trend chart
  function setupTrendChart() {
    const ctx = elements.trendChart.getContext('2d');
    
    trendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: timeLabels,
        datasets: [{
          label: activeParameter.toUpperCase(),
          data: mockData[activeParameter],
          borderColor: '#08c167',
          backgroundColor: 'rgba(8, 193, 103, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#08c167',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            },
            ticks: {
              color: '#6b7280'
            }
          },
          y: {
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            },
            ticks: {
              color: '#6b7280'
            }
          }
        }
      }
    });
  }



  // Update trend chart data
  function updateTrendChart() {
    if (trendChartInstance) {
      trendChartInstance.data.datasets[0].data = mockData[activeParameter];
      trendChartInstance.data.datasets[0].label = activeParameter.toUpperCase();
      trendChartInstance.update();
    }
  }

  // Update sensor values with animation
  function updateSensorValues() {
    const sensors = [
      { id: 'co2', value: 850, unit: 'ppm', status: 'moderate', name: 'Carbon Dioxide' },
      { id: 'voc', value: 305, unit: 'ppb', status: 'moderate', name: 'Air Toxins' },
      { id: 'pm25', value: 7.0, unit: 'µg/m³', status: 'good', name: 'Fine Particles' },
      { id: 'temp', value: 1.9, unit: '°C', status: 'normal', name: 'Temperature' },
      { id: 'humidity', value: 54, unit: '%', status: 'normal', name: 'Humidity' },
      { id: 'pm10', value: 4.1, unit: 'µg/m³', status: 'good', name: 'Coarse Particles' }
    ];

    sensors.forEach(sensor => {
      const valueEl = document.getElementById(`${sensor.id}-value`);
      const statusEl = document.querySelector(`#${sensor.id}-card .sensor-status`);
      const cardEl = document.getElementById(`${sensor.id}-card`);
      
      if (valueEl) {
        // Animate the value change
        animateValue(valueEl, 0, sensor.value, 1000);
      }
      
      if (statusEl && sensor.status) {
        statusEl.className = `sensor-status ${sensor.status}`;
        statusEl.textContent = sensor.status.charAt(0).toUpperCase() + sensor.status.slice(1);
      }
      
      // Update the data-status attribute for light indicator colors
      if (cardEl && sensor.status) {
        cardEl.setAttribute('data-status', sensor.status);
      }
    });
  }

  // Animate value changes
  function animateValue(element, start, end, duration) {
    const startTime = performance.now();
    const startValue = start;
    const change = end - start;
    
    function updateValue(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = startValue + (change * easeOutQuart);
      
      // Format the value based on the sensor type
      const formattedValue = Number.isInteger(end) ? Math.round(currentValue) : currentValue.toFixed(1);
      element.textContent = formattedValue;
      
      if (progress < 1) {
        requestAnimationFrame(updateValue);
      }
    }
    
    requestAnimationFrame(updateValue);
  }

  // Start periodic data updates
  function startDataUpdates() {
    setInterval(() => {
      // Simulate real-time updates
      updateSensorValues();
      
      // Update mock data with slight variations
      Object.keys(mockData).forEach(key => {
        mockData[key] = mockData[key].map(value => {
          const variation = (Math.random() - 0.5) * 0.1; // ±5% variation
          return Math.max(0, value * (1 + variation));
        });
      });
      
      // Update trend chart if it exists
      if (trendChartInstance) {
        updateTrendChart();
      }
    }, 5000); // Update every 5 seconds
  }

  // Update system health status
  function updateSystemHealth() {
    const healthTime = document.querySelector('.health-time');
    if (healthTime) {
      const now = new Date();
      const minutes = Math.floor((now.getTime() - Date.now() + 600000) / 60000); // Simulate 10 minutes ago
      healthTime.textContent = `${minutes} minutes ago`;
    }
  }

  // Setup user menu functionality
  function setupUserMenu() {
    // Toggle dropdown on user button click
    elements.userMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleUserDropdown();
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!elements.userMenuBtn.contains(e.target) && !elements.userDropdown.contains(e.target)) {
        closeUserDropdown();
      }
    });

    // Setup theme options
    const themeOptions = document.querySelectorAll('.theme-option');
    themeOptions.forEach(option => {
      option.addEventListener('click', () => {
        const theme = option.dataset.theme;
        changeTheme(theme);
        updateThemeOptionStates(theme);
      });
    });

    // Setup profile actions
    elements.editProfileBtn.addEventListener('click', () => {
      openEditProfileModal();
    });

    elements.changePasswordBtn.addEventListener('click', () => {
      openChangePasswordModal();
    });

    // Initialize theme option states
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    updateThemeOptionStates(currentTheme);
  }

  // Toggle user dropdown
  function toggleUserDropdown() {
    const isActive = elements.userDropdown.classList.contains('active');
    if (isActive) {
      closeUserDropdown();
    } else {
      openUserDropdown();
    }
  }

  // Open user dropdown
  function openUserDropdown() {
    elements.userDropdown.classList.add('active');
    elements.userMenuBtn.classList.add('active');
  }

  // Close user dropdown
  function closeUserDropdown() {
    elements.userDropdown.classList.remove('active');
    elements.userMenuBtn.classList.remove('active');
  }

  // Change theme from dropdown
  function changeTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('.app-layout').setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    
    // Update charts for new theme
    if (trendChartInstance) {
      trendChartInstance.destroy();
      setupTrendChart();
    }

  }

  // Update theme option states
  function updateThemeOptionStates(activeTheme) {
    const themeOptions = document.querySelectorAll('.theme-option');
    themeOptions.forEach(option => {
      option.classList.remove('active');
      if (option.dataset.theme === activeTheme) {
        option.classList.add('active');
      }
    });
  }

  // Open edit profile modal
  function openEditProfileModal() {
    closeUserDropdown();
    
    const modal = document.createElement('div');
    modal.className = 'profile-modal-overlay';
    modal.innerHTML = `
      <div class="profile-modal">
        <div class="modal-header">
          <h2>Edit Profile</h2>
          <button class="modal-close" aria-label="Close modal">×</button>
        </div>
        <div class="modal-content">
          <form class="profile-form">
            <div class="form-group">
              <label for="profileName">Full Name</label>
              <input type="text" id="profileName" value="John Doe" required>
            </div>
            <div class="form-group">
              <label for="profileEmail">Email</label>
              <input type="email" id="profileEmail" value="john.doe@example.com" required>
            </div>
            <div class="form-group">
              <label for="profileRole">Role</label>
              <select id="profileRole" required>
                <option value="Administrator">Administrator</option>
                <option value="Student">Student</option>
              </select>
            </div>
            <div class="form-actions">
              <button type="button" class="btn-secondary" onclick="this.closest('.profile-modal-overlay').remove()">Cancel</button>
              <button type="submit" class="btn-primary">Save Changes</button>
            </div>
          </form>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Setup close functionality
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => modal.remove());
    
    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    
    // Handle form submission
    const form = modal.querySelector('.profile-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // Here you would typically send the data to your backend
      alert('Profile updated successfully!');
      modal.remove();
    });
    
    // Animate modal in
    requestAnimationFrame(() => {
      modal.classList.add('active');
    });
  }

  // Open change password modal
  function openChangePasswordModal() {
    closeUserDropdown();
    
    const modal = document.createElement('div');
    modal.className = 'profile-modal-overlay';
    modal.innerHTML = `
      <div class="profile-modal">
        <div class="modal-header">
          <h2>Change Password</h2>
          <button class="modal-close" aria-label="Close modal">×</button>
        </div>
        <div class="modal-content">
          <form class="profile-form">
            <div class="form-group">
              <label for="currentPassword">Current Password</label>
              <input type="password" id="currentPassword" required>
            </div>
            <div class="form-group">
              <label for="newPassword">New Password</label>
              <input type="password" id="newPassword" required>
            </div>
            <div class="form-group">
              <label for="confirmPassword">Confirm New Password</label>
              <input type="password" id="confirmPassword" required>
            </div>
            <div class="form-actions">
              <button type="button" class="btn-secondary" onclick="this.closest('.profile-modal-overlay').remove()">Cancel</button>
              <button type="submit" class="btn-primary">Change Password</button>
            </div>
          </form>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Setup close functionality
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => modal.remove());
    
    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    
    // Handle form submission
    const form = modal.querySelector('.profile-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const newPassword = document.getElementById('newPassword').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      
      if (newPassword !== confirmPassword) {
        alert('New passwords do not match!');
        return;
      }
      
      // Here you would typically send the data to your backend
      alert('Password changed successfully!');
      modal.remove();
    });
    
    // Animate modal in
    requestAnimationFrame(() => {
      modal.classList.add('active');
    });
  }

  // Setup user management functionality
  function setupUserManagement() {
    // Setup navigation view switching
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        switchView(view);
      });
    });

    // Setup action buttons
    setupActionButtons();
  }

  // Switch between different views
  function switchView(viewName) {
    // Hide all view containers
    const viewContainers = document.querySelectorAll('.view-container');
    viewContainers.forEach(container => {
      container.classList.remove('active');
    });

    // Remove active class from all nav items
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    navItems.forEach(item => {
      item.classList.remove('active');
    });

    // Show the selected view
    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) {
      targetView.classList.add('active');
    }

    // Add active class to the clicked nav item
    const activeNavItem = document.querySelector(`[data-view="${viewName}"]`);
    if (activeNavItem) {
      activeNavItem.classList.add('active');
    }

    // Update main title based on view
    const mainTitle = document.querySelector('.main-title');
    if (mainTitle) {
      switch(viewName) {
        case 'dashboard':
          mainTitle.textContent = 'BreatheWise';
          break;
        case 'notifications':
          mainTitle.textContent = 'Notifications';
          break;
        case 'sms-history':
          mainTitle.textContent = 'SMS History';
          break;
        case 'user-management':
          mainTitle.textContent = 'User Management';
          break;
        default:
          mainTitle.textContent = 'BreatheWise';
      }
    }
  }

  // Dashboard is now always visible with all sections

  // Setup action buttons for edit/delete
  function setupActionButtons() {
    // Edit buttons
    document.querySelectorAll('.action-btn.edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const row = e.target.closest('tr');
        const userName = row.querySelector('.user-name').textContent;
        const userEmail = row.querySelector('td:nth-child(2)').textContent;
        const userRole = row.querySelector('.role-badge').textContent;
        openEditUserModal(userName, userEmail, userRole);
      });
    });

    // Delete buttons
    document.querySelectorAll('.action-btn.delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const row = e.target.closest('tr');
        const userName = row.querySelector('.user-name').textContent;
        if (confirm(`Are you sure you want to delete user "${userName}"?`)) {
          row.remove();
        }
      });
    });
  }

  // Open edit user modal
  function openEditUserModal(userName, userEmail, userRole) {
    const modal = document.createElement('div');
    modal.className = 'user-modal-overlay';
    modal.innerHTML = `
      <div class="user-modal">
        <div class="modal-header">
          <h2>Edit User</h2>
          <button class="modal-close" aria-label="Close modal">×</button>
        </div>
        <div class="modal-content">
          <form class="user-form">
            <div class="form-group">
              <label for="userName">Full Name</label>
              <input type="text" id="userName" value="${userName}" required>
            </div>
            <div class="form-group">
              <label for="userEmail">Email</label>
              <input type="email" id="userEmail" value="${userEmail}" required>
            </div>
            <div class="form-group">
              <label for="userPassword">Password</label>
              <input type="password" id="userPassword" placeholder="Leave blank to keep current">
            </div>
            <div class="form-group">
              <label for="userRole">Role</label>
              <select id="userRole" required>
                <option value="Admin" ${userRole === 'Admin' ? 'selected' : ''}>Admin</option>
                <option value="User" ${userRole === 'User' ? 'selected' : ''}>User</option>
                <option value="Viewer" ${userRole === 'Viewer' ? 'selected' : ''}>Viewer</option>
              </select>
            </div>
            <div class="form-actions">
              <button type="button" class="btn-secondary" onclick="this.closest('.user-modal-overlay').remove()">Cancel</button>
              <button type="submit" class="btn-primary">Update User</button>
            </div>
          </form>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Setup close functionality
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => modal.remove());
    
    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    
    // Handle form submission
    const form = modal.querySelector('.user-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const formData = {
        name: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        password: document.getElementById('userPassword').value,
        role: document.getElementById('userRole').value
      };
      
      // Update existing user
      updateUserInTable(formData);
      alert('User updated successfully!');
      modal.remove();
    });
    
    // Animate modal in
    requestAnimationFrame(() => {
      modal.classList.add('active');
    });
  }

  // Update existing user in table
  function updateUserInTable(userData) {
    // Find the row with matching email and update it
    const rows = elements.userTableBody.querySelectorAll('tr');
    rows.forEach(row => {
      const email = row.querySelector('td:nth-child(2)').textContent;
      if (email === userData.email) {
        const nameCell = row.querySelector('.user-name');
        const roleCell = row.querySelector('.role-badge');
        const avatarCell = row.querySelector('.user-avatar');
        
        nameCell.textContent = userData.name;
        roleCell.textContent = userData.role;
        roleCell.className = `role-badge ${userData.role.toLowerCase()}`;
        
        const initials = userData.name.split(' ').map(n => n[0]).join('').toUpperCase();
        avatarCell.textContent = initials;
        
        return;
      }
    });
  }

  // Initialize when DOM is loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Update system health every minute
  setInterval(updateSystemHealth, 60000);

})(); 