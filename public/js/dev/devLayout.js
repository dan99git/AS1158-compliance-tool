// devLayout.js - Tab navigation and dark mode for Development Lab

// Tab Management
export function initTabs() {
  const tabLinks = document.querySelectorAll('.tablinks');
  const tabContents = document.querySelectorAll('.tabcontent');
  
  tabLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetTab = e.target.getAttribute('data-tab');
      if (!targetTab) return;
      
      // Hide all tabs
      tabContents.forEach(content => {
        content.style.display = 'none';
      });
      tabLinks.forEach(l => l.classList.remove('active'));
      
      // Show selected tab
      const targetEl = document.getElementById(targetTab);
      if (targetEl) {
        targetEl.style.display = 'block';
      }
      e.target.classList.add('active');
    });
  });
}

// Dark Mode toggle
export function initDarkMode() {
  const darkModeToggle = document.getElementById('toggle-dark');
  if (!darkModeToggle) return;

  const isDark = localStorage.getItem('darkMode') === 'enabled';
  
  if (isDark) {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = 'Light Mode';
  }
  
  darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isNowDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isNowDark ? 'enabled' : 'disabled');
    darkModeToggle.textContent = isNowDark ? 'Light Mode' : 'Dark Mode';
  });
}
