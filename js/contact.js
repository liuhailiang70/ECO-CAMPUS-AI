// js/contact.js

document.addEventListener('DOMContentLoaded', function () {
  const contactForm = document.getElementById('contact-form');

  if (!contactForm) {
    console.error('Contact form "#contact-form" not found in DOM.');
    return;
  }

  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();

    // Read form values (kept here in case you want to send to a backend later)
    const formData = {
      name: document.getElementById('name').value,
      email: document.getElementById('email').value,
      organization: document.getElementById('organization').value,
      subject: document.getElementById('subject').value,
      message: document.getElementById('message').value
    };

    // Simulate form submission state
    const submitBtn = contactForm.querySelector('.submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    // Simulate network delay (e.g. API request)
    setTimeout(() => {
      // Reset form values
      contactForm.reset();

      // Create success alert
      const alertDiv = document.createElement('div');
      alertDiv.className = 'alert alert-success mt-3';
      alertDiv.innerHTML =
        '<i class="fas fa-check-circle"></i> Your message has been sent successfully! We will get back to you soon.';

      contactForm.appendChild(alertDiv);

      // Restore button state
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';

      // Remove alert after 3 seconds
      setTimeout(() => {
        alertDiv.remove();
      }, 3000);
    }, 1500);
  });
});
