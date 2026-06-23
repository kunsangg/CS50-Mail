document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);

  // Handle compose form submission
  document.querySelector('#compose-form').addEventListener('submit', send_email);

  // By default, load the inbox
  load_mailbox('inbox');
});

function compose_email() {
  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Clear out composition fields
  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
}

function send_email(event) {
  event.preventDefault();

  const recipients = document.querySelector('#compose-recipients').value;
  const subject = document.querySelector('#compose-subject').value;
  const body = document.querySelector('#compose-body').value;

  fetch('/emails', {
    method: 'POST',
    body: JSON.stringify({ recipients, subject, body })
  })
  .then(response => response.json())
  .then(result => {
    if (result.error) {
      alert(result.error);
    } else {
      load_mailbox('sent');
    }
  });
}

function load_mailbox(mailbox) {
  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#email-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    emails.forEach(email => {
      const row = document.createElement('div');
      row.className = 'email-row';
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.padding = '10px';
      row.style.border = '1px solid #ccc';
      row.style.marginBottom = '4px';
      row.style.cursor = 'pointer';
      row.style.backgroundColor = email.read ? '#f0f0f0' : 'white';

      row.innerHTML = `
        <span><strong>${email.sender}</strong></span>
        <span style="flex:1; padding: 0 16px;">${email.subject}</span>
        <span style="color: #888;">${email.timestamp}</span>
      `;

      row.addEventListener('click', () => view_email(email.id, mailbox));
      document.querySelector('#emails-view').append(row);
    });
  });
}

function view_email(email_id, mailbox) {
  // Show the email view and hide others
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Mark as read
  fetch(`/emails/${email_id}`, {
    method: 'PUT',
    body: JSON.stringify({ read: true })
  });

  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {
    const view = document.querySelector('#email-view');
    view.innerHTML = '';

    // Email header
    const header = document.createElement('div');
    header.innerHTML = `
      <p><strong>From:</strong> ${email.sender}</p>
      <p><strong>To:</strong> ${email.recipients.join(', ')}</p>
      <p><strong>Subject:</strong> ${email.subject}</p>
      <p><strong>Timestamp:</strong> ${email.timestamp}</p>
    `;
    view.append(header);

    // Action buttons
    const btnRow = document.createElement('div');
    btnRow.style.marginBottom = '16px';

    // Reply button
    const replyBtn = document.createElement('button');
    replyBtn.className = 'btn btn-sm btn-outline-primary';
    replyBtn.style.marginRight = '8px';
    replyBtn.innerText = 'Reply';
    replyBtn.addEventListener('click', () => reply_email(email));
    btnRow.append(replyBtn);

    // Archive / Unarchive button (only for inbox and archive, not sent)
    if (mailbox === 'inbox' || mailbox === 'archive') {
      const archiveBtn = document.createElement('button');
      archiveBtn.className = 'btn btn-sm btn-outline-secondary';
      archiveBtn.innerText = email.archived ? 'Unarchive' : 'Archive';
      archiveBtn.addEventListener('click', () => {
        fetch(`/emails/${email.id}`, {
          method: 'PUT',
          body: JSON.stringify({ archived: !email.archived })
        })
        .then(() => load_mailbox('inbox'));
      });
      btnRow.append(archiveBtn);
    }

    view.append(btnRow);

    // Divider
    const hr = document.createElement('hr');
    view.append(hr);

    // Body
    const body = document.createElement('p');
    body.style.whiteSpace = 'pre-wrap';
    body.innerText = email.body;
    view.append(body);
  });
}

function reply_email(email) {
  compose_email();

  // Pre-fill recipient
  document.querySelector('#compose-recipients').value = email.sender;

  // Pre-fill subject with Re: prefix
  const subject = email.subject.startsWith('Re: ') ? email.subject : `Re: ${email.subject}`;
  document.querySelector('#compose-subject').value = subject;

  // Pre-fill body with quote
  document.querySelector('#compose-body').value = `\n\nOn ${email.timestamp} ${email.sender} wrote:\n${email.body}`;
}
