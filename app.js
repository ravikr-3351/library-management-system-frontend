
/* app.js - auth & app logic for frontend demo */
const DB = {
  get: (k)=> JSON.parse(localStorage.getItem(k) || 'null'),
  set: (k,v)=> localStorage.setItem(k, JSON.stringify(v)),
  remove: (k)=> localStorage.removeItem(k)
};

function seed(){
  if(!DB.get('users')){
    // two default users: admin and a client
    const users = [
      {id:'UADM', role:'admin', name:'Admin', email:'admin@library.com', password:'admin123'},
      {id:'UCLI1', role:'client', name:'Ravi Kumar', email:'ravi@demo.com', password:'ravi123'}
    ];
    DB.set('users', users);
  }
  if(!DB.get('books')){
    const books = [
      {id:'B001', title:'Introduction to Algorithms', author:'Cormen', category:'CS', year:2009, copies:4, available:4},
      {id:'B002', title:'Clean Code', author:'Robert C. Martin', category:'SE', year:2008, copies:3, available:2},
      {id:'B003', title:'Discrete Mathematics', author:'Kenneth Rosen', category:'Math', year:2012, copies:2, available:2},
    ];
    DB.set('books', books);
  }
  if(!DB.get('transactions')) DB.set('transactions', []);
}

function initApp(){
  seed();
  const page = document.body.dataset.page;
  if(page && window['init_'+page]) window['init_'+page]();
}

/* Auth helpers */
function findUserByEmail(email){ const users = DB.get('users')||[]; return users.find(u=>u.email===email); }
function authSignup(role, name, email, password){
  const users = DB.get('users')||[];
  if(findUserByEmail(email)) return {ok:false, msg:'Email already registered.'};
  const id = (role==='admin'?'UADM':'UCLI') + Math.random().toString(36).slice(2,6).toUpperCase();
  users.push({id, role, name, email, password});
  DB.set('users', users);
  return {ok:true};
}
function authLogin(email, password){
  const user = findUserByEmail(email);
  if(!user) return {ok:false, msg:'No account with this email.'};
  if(user.password !== password) return {ok:false, msg:'Incorrect password.'};
  DB.set('currentUser', user);
  return {ok:true, user};
}
function authLogout(){ DB.remove('currentUser'); window.location='index.html'; }
function requireAuth(allowedRoles){
  const user = DB.get('currentUser');
  if(!user) { window.location='index.html'; return null; }
  if(allowedRoles && !allowedRoles.includes(user.role)){ window.location='index.html'; return null; }
  return user;
}

/* Pages */
/* index (landing) */
function init_index(){
  // show role chooser; no special logic
}

/* admin signup/login */
function init_admin_signup(){
  const form = document.getElementById('adminSignupForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name=form.name.value.trim(), email=form.email.value.trim(), pass=form.password.value.trim();
    const res = authSignup('admin', name, email, pass);
    if(!res.ok) return alert(res.msg);
    alert('Admin registered. Please login.'); window.location='admin-login.html';
  });
}
function init_admin_login(){
  const form = document.getElementById('adminLoginForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const res = authLogin(form.email.value.trim(), form.password.value.trim());
    if(!res.ok) return alert(res.msg);
    if(res.user.role!=='admin') { alert('Not an admin account'); DB.remove('currentUser'); return; }
    window.location='admin-dashboard.html';
  });
}

/* client signup/login */
function init_client_signup(){
  const form = document.getElementById('clientSignupForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name=form.name.value.trim(), email=form.email.value.trim(), pass=form.password.value.trim();
    const res = authSignup('client', name, email, pass);
    if(!res.ok) return alert(res.msg);
    alert('Signup successful. Please login.'); window.location='client-login.html';
  });
}
function init_client_login(){
  const form = document.getElementById('clientLoginForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const res = authLogin(form.email.value.trim(), form.password.value.trim());
    if(!res.ok) return alert(res.msg);
    if(res.user.role!=='client') { alert('Not a client account'); DB.remove('currentUser'); return; }
    window.location='client-dashboard.html';
  });
}

/* admin dashboard */
function init_admin_dashboard(){
  const user = requireAuth(['admin']);
  if(!user) return;
  document.getElementById('adminName').innerText = user.name;
  const books = DB.get('books')||[], members = (DB.get('users')||[]).filter(u=>u.role==='client'), trans = DB.get('transactions')||[];
  document.getElementById('statBooks').innerText = books.length;
  document.getElementById('statMembers').innerText = members.length;
  document.getElementById('statActive').innerText = trans.filter(t=>!t.returned).length;
}

/* manage books */
function init_manage_books(){
  const user = requireAuth(['admin']); if(!user) return;
  const tbody = document.getElementById('booksTbody');
  const books = DB.get('books')||[];
  function render(){
    tbody.innerHTML='';
    (DB.get('books')||[]).forEach(b=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${b.id}</td><td>${b.title}</td><td>${b.author}</td><td>${b.category}</td><td>${b.year}</td><td>${b.available}/${b.copies}</td>
      <td><button class="btn btn-sm btn-outline-secondary" onclick="editBook('${b.id}')">Edit</button></td>`;
      tbody.appendChild(tr);
    });
  }
  render();
  const form = document.getElementById('addBookForm');
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const books = DB.get('books')||[];
    const id = 'B' + Math.random().toString(36).slice(2,5).toUpperCase();
    const book = {id, title:form.title.value.trim(), author:form.author.value.trim(), category:form.category.value.trim(), year:parseInt(form.year.value)||2025, copies:parseInt(form.copies.value)||1, available:parseInt(form.copies.value)||1};
    books.unshift(book); DB.set('books', books); alert('Book added'); render(); form.reset();
  });
}
function editBook(id){
  window.location = 'edit-book-admin.html?id='+id;
}
function init_edit_book_admin(){
  const user = requireAuth(['admin']); if(!user) return;
  const params = new URLSearchParams(location.search); const id = params.get('id');
  const books = DB.get('books')||[]; const idx = books.findIndex(b=>b.id===id);
  if(idx<0) { document.getElementById('editArea').innerHTML = '<div class="alert alert-warning">Book not found</div>'; return; }
  const book = books[idx];
  const form = document.getElementById('editBookForm');
  form.title.value = book.title; form.author.value = book.author; form.category.value = book.category; form.year.value = book.year; form.copies.value = book.copies;
  form.addEventListener('submit',(e)=>{ e.preventDefault(); book.title=form.title.value.trim(); book.author=form.author.value.trim(); book.category=form.category.value.trim(); const newCopies = parseInt(form.copies.value)||book.copies; const diff = newCopies - book.copies; book.copies=newCopies; book.available = Math.max(0, book.available + diff); DB.set('books', books); alert('Saved'); window.location='manage-books.html'; });
}

/* manage members */
function init_manage_members(){
  const user = requireAuth(['admin']); if(!user) return;
  const tbody = document.getElementById('membersTbody');
  const members = (DB.get('users')||[]).filter(u=>u.role==='client');
  members.forEach(m=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${m.id}</td><td>${m.name}</td><td>${m.email}</td><td><button class="btn btn-sm btn-outline-secondary" onclick="viewMember('${m.id}')">View</button></td>`;
    tbody.appendChild(tr);
  });
}
function viewMember(id){ alert('Member: ' + id); }

/* issue & return (admin) */
function init_issue_book(){
  const user = requireAuth(['admin']); if(!user) return;
  const books = DB.get('books')||[]; const members = (DB.get('users')||[]).filter(u=>u.role==='client');
  const bsel = document.getElementById('issueBookId'); const msel = document.getElementById('issueMemberId');
  books.forEach(b=> { if(b.available>0) bsel.innerHTML += `<option value="${b.id}">${b.id} — ${b.title} (${b.available})</option>`; });
  members.forEach(m=> msel.innerHTML += `<option value="${m.id}">${m.id} — ${m.name}</option>`);
  document.getElementById('issueForm').addEventListener('submit',(e)=>{ e.preventDefault(); const bid=e.target.book.value, mid=e.target.member.value, due=e.target.due.value; const books = DB.get('books'); const idx = books.findIndex(b=>b.id===bid); if(idx<0) return alert('Invalid'); if(books[idx].available<=0) return alert('No copies'); books[idx].available -=1; DB.set('books', books); const tx = {id:'T'+Math.random().toString(36).slice(2,6).toUpperCase(), bookId:bid, memberId:mid, issued:new Date().toISOString().slice(0,10), due, returned:false}; const transactions = DB.get('transactions')||[]; transactions.unshift(tx); DB.set('transactions', transactions); alert('Issued'); window.location='admin-dashboard.html'; });
}

/* transactions view for admin */
function init_transactions_admin(){
  const user = requireAuth(['admin']); if(!user) return;
  const tbody = document.getElementById('transTbody'); const transactions = DB.get('transactions')||[];
  transactions.forEach(t=>{ const tr = document.createElement('tr'); tr.innerHTML = `<td>${t.id}</td><td>${t.bookId}</td><td>${t.memberId}</td><td>${t.issued}</td><td>${t.due}</td><td>${t.returned? 'Yes' : 'No'}</td><td>${t.returned? '' : `<button class="btn btn-sm btn-primary" onclick="adminReturn('${t.id}')">Return</button>`}</td>`; tbody.appendChild(tr); });
}
function adminReturn(id){ const txs = DB.get('transactions')||[]; const tx = txs.find(t=>t.id===id); if(!tx) return alert('Not found'); if(tx.returned) return alert('Already'); tx.returned = true; const books = DB.get('books')||[]; const b = books.find(bb=>bb.id===tx.bookId); if(b) b.available = Math.min(b.copies, b.available + 1); DB.set('books', books); DB.set('transactions', txs); alert('Returned'); window.location.reload(); }

/* client dashboard */
function init_client_dashboard(){
  const user = requireAuth(['client']); if(!user) return;
  document.getElementById('clientName').innerText = user.name;
  const myTx = (DB.get('transactions')||[]).filter(t=>t.memberId===user.id);
  document.getElementById('myIssued').innerText = myTx.filter(t=>!t.returned).length;
  document.getElementById('myHistory').innerText = myTx.length;
}

/* client search & issue request (client can request issue which admin must perform in this demo) */
function init_search_books(){
  const tbody = document.getElementById('searchTbody'); const q = document.getElementById('searchQ');
  function render(filter=''){ tbody.innerHTML=''; (DB.get('books')||[]).filter(b=> (b.title + b.author + b.category).toLowerCase().includes(filter.toLowerCase())).forEach(b=>{ const tr = document.createElement('tr'); tr.innerHTML = `<td>${b.id}</td><td>${b.title}</td><td>${b.author}</td><td>${b.category}</td><td>${b.available}</td><td><button class="btn btn-sm btn-outline-primary" onclick="requestIssue('${b.id}')">Request</button></td>`; tbody.appendChild(tr); }); }
  render('');
  q.addEventListener('input',(e)=>render(e.target.value));
}
function requestIssue(bookId){
  const user = requireAuth(['client']); if(!user) return;
  // create a transaction with returned=false but admin must confirm in real app; here we directly issue if available
  const books = DB.get('books')||[]; const idx = books.findIndex(b=>b.id===bookId);
  if(books[idx].available<=0) return alert('No copies available');
  books[idx].available -=1; DB.set('books', books);
  const tx = {id:'T'+Math.random().toString(36).slice(2,6).toUpperCase(), bookId, memberId:user.id, issued:new Date().toISOString().slice(0,10), due:new Date(Date.now()+14*24*3600).toISOString().slice(0,10), returned:false};
  const txs = DB.get('transactions')||[]; txs.unshift(tx); DB.set('transactions', txs); alert('Book issued to you (demo).'); window.location='my-books.html';
}

/* my-books page */
function init_my_books(){
  const user = requireAuth(['client']); if(!user) return;
  const tbody = document.getElementById('myTbody');
  (DB.get('transactions')||[]).filter(t=>t.memberId===user.id).forEach(t=>{ const tr = document.createElement('tr'); tr.innerHTML = `<td>${t.id}</td><td>${t.bookId}</td><td>${t.issued}</td><td>${t.due}</td><td>${t.returned? 'Yes':'No'}</td><td>${t.returned? '' : `<button class="btn btn-sm btn-primary" onclick="clientReturn('${t.id}')">Return</button>`}</td>`; tbody.appendChild(tr); });
}
function clientReturn(id){ const txs = DB.get('transactions')||[]; const tx = txs.find(t=>t.id===id); if(!tx) return alert('Not found'); if(tx.returned) return alert('Already'); tx.returned = true; const books = DB.get('books')||[]; const b = books.find(bb=>bb.id===tx.bookId); if(b) b.available = Math.min(b.copies, b.available + 1); DB.set('books', books); DB.set('transactions', txs); alert('Returned'); window.location.reload(); }

/* Enhanced Library Management Functions */

/* Book Reservation System */
function reserveBook(bookId){
  const user = requireAuth(['client']); if(!user) return;
  const books = DB.get('books')||[]; const book = books.find(b=>b.id===bookId);
  if(!book) return alert('Book not found');
  if(book.available>0) return alert('Book is available! No need to reserve.');
  
  const reservations = DB.get('reservations')||[];
  if(reservations.find(r=>r.bookId===bookId && r.memberId===user.id && !r.fulfilled)){
    return alert('You already have an active reservation for this book');
  }
  
  reservations.push({id:'R'+Math.random().toString(36).slice(2,6).toUpperCase(), bookId, memberId:user.id, reserved:new Date().toISOString().slice(0,10), fulfilled:false});
  DB.set('reservations', reservations);
  alert('Book reserved successfully! You will be notified when it\'s available.');
}

function cancelReservation(reservationId){
  const reservations = DB.get('reservations')||[];
  const idx = reservations.findIndex(r=>r.id===reservationId);
  if(idx<0) return alert('Reservation not found');
  reservations.splice(idx, 1);
  DB.set('reservations', reservations);
  alert('Reservation cancelled');
  window.location.reload();
}

/* Fine/Penalty Management */
function calculateFines(){
  const transactions = DB.get('transactions')||[];
  const fines = DB.get('fines')||[];
  const today = new Date().toISOString().slice(0,10);
  
  transactions.forEach(t=>{
    if(!t.returned && t.due < today){
      if(!fines.find(f=>f.transactionId===t.id)){
        const daysOverdue = Math.floor((new Date(today) - new Date(t.due))/86400000);
        const fineAmount = daysOverdue * 2; // 2 per day
        fines.push({id:'F'+Math.random().toString(36).slice(2,6).toUpperCase(), transactionId:t.id, memberId:t.memberId, bookId:t.bookId, amount:fineAmount, paid:false, generated:today});
      }
    }
  });
  DB.set('fines', fines);
  return fines;
}

function getMemberFines(memberId){
  calculateFines();
  const fines = DB.get('fines')||[];
  return fines.filter(f=>f.memberId===memberId);
}

function payFine(fineId){
  const fines = DB.get('fines')||[];
  const fine = fines.find(f=>f.id===fineId);
  if(!fine) return alert('Fine not found');
  if(fine.paid) return alert('Already paid');
  fine.paid = true;
  DB.set('fines', fines);
  alert('Fine paid: Rs.' + fine.amount);
  window.location.reload();
}

/* Book Rating & Reviews */
function addReview(bookId, rating, comment){
  const user = requireAuth(['client']); if(!user) return;
  const reviews = DB.get('reviews')||[];
  if(reviews.find(r=>r.bookId===bookId && r.memberId===user.id)){
    return alert('You already reviewed this book');
  }
  reviews.push({id:'RV'+Math.random().toString(36).slice(2,6).toUpperCase(), bookId, memberId:user.id, rating:parseInt(rating), comment, date:new Date().toISOString().slice(0,10)});
  DB.set('reviews', reviews);
  alert('Review added');
}

function getBookReviews(bookId){
  const reviews = DB.get('reviews')||[];
  return reviews.filter(r=>r.bookId===bookId);
}

function getAverageRating(bookId){
  const reviews = getBookReviews(bookId);
  if(reviews.length===0) return 0;
  return (reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1);
}

/* Book Categories & Advanced Search */
function getBooksByCategory(category){
  const books = DB.get('books')||[];
  return books.filter(b=>b.category.toLowerCase()===category.toLowerCase());
}

function advancedSearch(title='', author='', category='', year=''){
  let books = DB.get('books')||[];
  if(title) books = books.filter(b=>b.title.toLowerCase().includes(title.toLowerCase()));
  if(author) books = books.filter(b=>b.author.toLowerCase().includes(author.toLowerCase()));
  if(category) books = books.filter(b=>b.category.toLowerCase()===category.toLowerCase());
  if(year) books = books.filter(b=>b.year===parseInt(year));
  return books;
}

/* Member Statistics & Activity */
function getMemberStats(memberId){
  const transactions = DB.get('transactions')||[];
  const memberTx = transactions.filter(t=>t.memberId===memberId);
  const fines = getMemberFines(memberId);
  const totalFine = fines.reduce((sum,f)=>sum+(f.paid?0:f.amount),0);
  
  return {
    totalBooksIssued: memberTx.length,
    booksCurrentlyIssued: memberTx.filter(t=>!t.returned).length,
    booksReturned: memberTx.filter(t=>t.returned).length,
    totalFinesAmount: totalFine,
    unpaidFines: fines.filter(f=>!f.paid).length
  };
}

function getAllMemberStats(){
  const users = DB.get('users')||[];
  const members = users.filter(u=>u.role==='client');
  return members.map(m=>({...m, stats:getMemberStats(m.id)}));
}

/* Recommended Books */
function getRecommendedBooks(memberId){
  const user = DB.get('users')||[].find(u=>u.id===memberId);
  if(!user) return [];
  
  const memberTx = (DB.get('transactions')||[]).filter(t=>t.memberId===memberId);
  const memberBooks = memberTx.map(t=>t.bookId);
  const memberTransactions = memberTx.map(t=>{
    const books = DB.get('books')||[];
    return books.find(b=>b.id===t.bookId);
  }).filter(b=>b);
  
  // Get categories user has read
  const categories = [...new Set(memberTransactions.map(b=>b.category))];
  
  // Recommend similar category books user hasn't read
  const books = DB.get('books')||[];
  const recommendations = books.filter(b=>!memberBooks.includes(b.id) && categories.includes(b.category));
  return recommendations.slice(0,5);
}

/* Renewal System */
function renewBook(transactionId){
  const user = requireAuth(['client']); if(!user) return;
  const transactions = DB.get('transactions')||[];
  const tx = transactions.find(t=>t.id===transactionId);
  if(!tx) return alert('Transaction not found');
  if(tx.memberId!==user.id) return alert('Unauthorized');
  if(tx.returned) return alert('Book already returned');
  if(tx.renewalCount && tx.renewalCount>=2) return alert('Maximum renewals exceeded');
  
  const currentDue = new Date(tx.due);
  const newDue = new Date(currentDue.getTime() + 14*24*3600000);
  tx.due = newDue.toISOString().slice(0,10);
  tx.renewalCount = (tx.renewalCount||0) + 1;
  DB.set('transactions', transactions);
  alert('Book renewed until ' + tx.due);
}

/* Admin Reports */
function getLibraryStats(){
  const books = DB.get('books')||[];
  const transactions = DB.get('transactions')||[];
  const users = DB.get('users')||[];
  const members = users.filter(u=>u.role==='client');
  const fines = DB.get('fines')||[];
  
  return {
    totalBooks: books.length,
    totalCopies: books.reduce((sum,b)=>sum+b.copies,0),
    availableCopies: books.reduce((sum,b)=>sum+b.available,0),
    totalMembers: members.length,
    activeTransactions: transactions.filter(t=>!t.returned).length,
    totalTransactions: transactions.length,
    totalFinesCollected: fines.filter(f=>f.paid).reduce((sum,f)=>sum+f.amount,0),
    pendingFines: fines.filter(f=>!f.paid).length
  };
}

function getOverdueBooks(){
  const today = new Date().toISOString().slice(0,10);
  const transactions = DB.get('transactions')||[];
  const books = DB.get('books')||[];
  const users = DB.get('users')||[];
  
  return transactions.filter(t=>!t.returned && t.due<today).map(t=>{
    const book = books.find(b=>b.id===t.bookId);
    const member = users.find(u=>u.id===t.memberId);
    const daysOverdue = Math.floor((new Date(today)-new Date(t.due))/86400000);
    return {transactionId:t.id, book:book?.title, member:member?.name, memberEmail:member?.email, daysOverdue, due:t.due};
  });
}

/* Wishlist Management */
function addToWishlist(bookId){
  const user = requireAuth(['client']); if(!user) return;
  const wishlist = DB.get('wishlist')||[];
  if(wishlist.find(w=>w.bookId===bookId && w.memberId===user.id)){
    return alert('Already in your wishlist');
  }
  wishlist.push({bookId, memberId:user.id, added:new Date().toISOString().slice(0,10)});
  DB.set('wishlist', wishlist);
  alert('Added to wishlist');
}

function getWishlist(memberId){
  const wishlist = DB.get('wishlist')||[];
  const books = DB.get('books')||[];
  return wishlist.filter(w=>w.memberId===memberId).map(w=>books.find(b=>b.id===w.bookId)).filter(b=>b);
}

function removeFromWishlist(bookId){
  const user = requireAuth(['client']); if(!user) return;
  const wishlist = DB.get('wishlist')||[];
  const idx = wishlist.findIndex(w=>w.bookId===bookId && w.memberId===user.id);
  if(idx<0) return alert('Not in wishlist');
  wishlist.splice(idx,1);
  DB.set('wishlist', wishlist);
  alert('Removed from wishlist');
  window.location.reload();
}

/* Book Damage/Loss Report */
function reportDamage(transactionId, description){
  const transactions = DB.get('transactions')||[];
  const tx = transactions.find(t=>t.id===transactionId);
  if(!tx) return alert('Transaction not found');
  
  const damageReports = DB.get('damageReports')||[];
  damageReports.push({id:'D'+Math.random().toString(36).slice(2,6).toUpperCase(), transactionId, description, reported:new Date().toISOString().slice(0,10), status:'pending'});
  DB.set('damageReports', damageReports);
  alert('Damage report submitted');
}

function getDamageReports(){
  return DB.get('damageReports')||[];
}

/* Export Data */
function exportTransactionsToCSV(){
  const transactions = DB.get('transactions')||[];
  let csv = 'ID,Book ID,Member ID,Issued,Due,Returned\n';
  transactions.forEach(t=>{
    csv += `${t.id},${t.bookId},${t.memberId},${t.issued},${t.due},${t.returned}\n`;
  });
  const blob = new Blob([csv],{type:'text/csv'});
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download='transactions.csv'; a.click();
}

/* Dashboard Navigation & Admin Functions */
function goToManageBooks(){
  requireAuth(['admin']) && (window.location='manage-books.html');
}
function goToManageMembers(){
  requireAuth(['admin']) && (window.location='manage-members.html');
}
function goToTransactions(){
  requireAuth(['admin']) && (window.location='transactions-admin.html');
}
function goToSearchBooks(){
  requireAuth(['client']) && (window.location='search-books.html');
}
function goToMyBooks(){
  requireAuth(['client']) && (window.location='my-books.html');
}
function goToDashboard(){
  const user = DB.get('currentUser');
  if(!user) return window.location='index.html';
  window.location = user.role==='admin'?'admin-dashboard.html':'client-dashboard.html';
}

/* Delete Book Function */
function deleteBook(bookId){
  if(!confirm('Are you sure you want to delete this book?')) return;
  const books = DB.get('books')||[];
  const idx = books.findIndex(b=>b.id===bookId);
  if(idx<0) return alert('Book not found');
  const book = books[idx];
  books.splice(idx, 1);
  DB.set('books', books);
  alert('Book deleted: ' + book.title);
  window.location.reload();
}

/* View Member Details */
function viewMemberDetails(memberId){
  const users = DB.get('users')||[];
  const member = users.find(u=>u.id===memberId);
  if(!member) return alert('Member not found');
  
  const stats = getMemberStats(memberId);
  const details = `
    Name: ${member.name}
    Email: ${member.email}
    Total Books Issued: ${stats.totalBooksIssued}
    Currently Issued: ${stats.booksCurrentlyIssued}
    Books Returned: ${stats.booksReturned}
    Pending Fines: Rs.${stats.totalFinesAmount}
  `;
  alert(details);
}

/* Issue Book Admin */
function issueBookAdmin(){
  const user = requireAuth(['admin']); if(!user) return;
  window.location='issue-book.html';
}

/* Renew Book Dialog */
function showRenewDialog(transactionId){
  const user = requireAuth(['client']); if(!user) return;
  if(confirm('Renew this book for 14 more days?')){
    renewBook(transactionId);
  }
}

/* View Fines */
function viewMyFines(){
  const user = requireAuth(['client']); if(!user) return;
  const fines = getMemberFines(user.id);
  if(fines.length===0) return alert('No fines');
  
  let finesList = 'Your Fines:\n';
  fines.forEach(f=>{
    finesList += `\nTransaction: ${f.transactionId}\nAmount: Rs.${f.amount}\nStatus: ${f.paid?'Paid':'Pending'}\n`;
  });
  alert(finesList);
}

/* View Recommendations */
function viewRecommendations(){
  const user = requireAuth(['client']); if(!user) return;
  const recommendations = getRecommendedBooks(user.id);
  if(recommendations.length===0) return alert('No recommendations available');
  
  let list = 'Recommended Books:\n';
  recommendations.forEach(b=>{
    list += `\n${b.title} by ${b.author}\n`;
  });
  alert(list);
}

/* View Wishlist */
function viewWishlist(){
  const user = requireAuth(['client']); if(!user) return;
  const wishlist = getWishlist(user.id);
  if(wishlist.length===0) return alert('Wishlist is empty');
  
  let list = 'Your Wishlist:\n';
  wishlist.forEach(b=>{
    list += `\n${b.title} by ${b.author} (${b.available} copies)\n`;
  });
  alert(list);
}

/* Add to Wishlist Dialog */
function addToWishlistDialog(bookId){
  const user = requireAuth(['client']); if(!user) return;
  if(confirm('Add this book to your wishlist?')){
    addToWishlist(bookId);
  }
}

/* Report Damage */
function reportDamageDialog(transactionId){
  const user = requireAuth(['client']); if(!user) return;
  const description = prompt('Describe the damage/issue:');
  if(description){
    reportDamage(transactionId, description);
  }
}

/* View Book Reviews */
function viewBookReviews(bookId){
  const reviews = getBookReviews(bookId);
  const avgRating = getAverageRating(bookId);
  
  if(reviews.length===0) return alert('No reviews yet');
  
  let reviewsText = `Book Reviews (Avg Rating: ${avgRating}/5)\n\n`;
  reviews.forEach(r=>{
    reviewsText += `${r.rating}/5 - ${r.comment}\n(${r.date})\n\n`;
  });
  alert(reviewsText);
}

/* Add Review Dialog */
function addReviewDialog(bookId){
  const user = requireAuth(['client']); if(!user) return;
  const rating = prompt('Rating (1-5):', '5');
  if(!rating) return;
  const comment = prompt('Your comment:');
  if(comment){
    addReview(bookId, rating, comment);
  }
}

/* Admin Stats */
function viewAdminStats(){
  const user = requireAuth(['admin']); if(!user) return;
  const stats = getLibraryStats();
  
  const statsText = `
    Library Statistics:
    
    Total Books: ${stats.totalBooks}
    Total Copies: ${stats.totalCopies}
    Available Copies: ${stats.availableCopies}
    
    Members: ${stats.totalMembers}
    Active Transactions: ${stats.activeTransactions}
    Total Transactions: ${stats.totalTransactions}
    
    Total Fines Collected: Rs.${stats.totalFinesCollected}
    Pending Fines: Rs.${stats.pendingFines}
  `;
  alert(statsText);
}

/* View Overdue Books */
function viewOverdueBooks(){
  const user = requireAuth(['admin']); if(!user) return;
  const overdue = getOverdueBooks();
  
  if(overdue.length===0) return alert('No overdue books');
  
  let list = 'Overdue Books:\n';
  overdue.forEach(item=>{
    list += `\n${item.book}\nMember: ${item.member} (${item.memberEmail})\nDays Overdue: ${item.daysOverdue}\n`;
  });
  alert(list);
}

/* Reserve Book Dialog */
function reserveBookDialog(bookId){
  const user = requireAuth(['client']); if(!user) return;
  const books = DB.get('books')||[];
  const book = books.find(b=>b.id===bookId);
  if(!book) return alert('Book not found');
  
  if(book.available>0){
    alert('This book is available! You can request it now.');
    return requestIssue(bookId);
  }
  
  if(confirm(`Reserve "${book.title}"?`)){
    reserveBook(bookId);
  }
}

/* Get Reservations */
function getMyReservations(){
  const user = requireAuth(['client']); if(!user) return;
  const reservations = (DB.get('reservations')||[]).filter(r=>r.memberId===user.id);
  
  if(reservations.length===0) return alert('No reservations');
  
  let list = 'Your Reservations:\n';
  reservations.forEach(r=>{
    const books = DB.get('books')||[];
    const book = books.find(b=>b.id===r.bookId);
    list += `\n${book?book.title:'Unknown'}\nReserved: ${r.reserved}\n`;
  });
  alert(list);
}

/* Export Books Report */
function exportBooksReport(){
  const user = requireAuth(['admin']); if(!user) return;
  const books = DB.get('books')||[];
  let csv = 'ID,Title,Author,Category,Year,Copies,Available\n';
  books.forEach(b=>{
    csv += `${b.id},"${b.title}","${b.author}",${b.category},${b.year},${b.copies},${b.available}\n`;
  });
  const blob = new Blob([csv],{type:'text/csv'});
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download='books-report.csv'; a.click();
}

/* Export Members Report */
function exportMembersReport(){
  const user = requireAuth(['admin']); if(!user) return;
  const members = (DB.get('users')||[]).filter(u=>u.role==='client');
  let csv = 'ID,Name,Email,Phone\n';
  members.forEach(m=>{
    csv += `${m.id},"${m.name}",${m.email},N/A\n`;
  });
  const blob = new Blob([csv],{type:'text/csv'});
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download='members-report.csv'; a.click();
}

/* Send Notification to Member */
function sendNotificationDialog(memberId){
  const user = requireAuth(['admin']); if(!user) return;
  const users = DB.get('users')||[];
  const member = users.find(u=>u.id===memberId);
  if(!member) return alert('Member not found');
  
  const message = prompt(`Send notification to ${member.name}:`);
  if(message){
    const notifications = DB.get('notifications')||[];
    notifications.push({id:'N'+Math.random().toString(36).slice(2,6).toUpperCase(), memberId, message, sent:new Date().toISOString()});
    DB.set('notifications', notifications);
    alert('Notification sent to ' + member.name);
  }
}

/* View All Members Stats */
function viewAllMembersStats(){
  const user = requireAuth(['admin']); if(!user) return;
  const stats = getAllMemberStats();
  
  let text = 'Member Statistics:\n\n';
  stats.forEach(m=>{
    text += `${m.name}: ${m.stats.booksCurrentlyIssued} issued, ${m.stats.unpaidFines} fines\n`;
  });
  alert(text);
}

/* Search Books Advanced */
function advancedSearchBooks(){
  const user = requireAuth(['admin']); if(!user) return;
  const title = prompt('Search by title (leave empty to skip):') || '';
  const author = prompt('Search by author (leave empty to skip):') || '';
  const category = prompt('Search by category (leave empty to skip):') || '';
  const year = prompt('Search by year (leave empty to skip):') || '';
  
  const results = advancedSearch(title, author, category, year);
  
  if(results.length===0) return alert('No books found');
  
  let text = `Found ${results.length} books:\n\n`;
  results.forEach(b=>{
    text += `${b.title} by ${b.author} (${b.available}/${b.copies})\n`;
  });
  alert(text);
}

/* Export Fines Report */
function exportFinesReport(){
  const user = requireAuth(['admin']); if(!user) return;
  const fines = DB.get('fines')||[];
  let csv = 'ID,Member ID,Book ID,Amount,Paid,Generated\n';
  fines.forEach(f=>{
    csv += `${f.id},${f.memberId},${f.bookId},${f.amount},${f.paid?'Yes':'No'},${f.generated}\n`;
  });
  const blob = new Blob([csv],{type:'text/csv'});
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download='fines-report.csv'; a.click();
}

/* Calculate & View Pending Fines */
function calculatePendingFines(){
  const user = requireAuth(['admin']); if(!user) return;
  calculateFines();
  const fines = DB.get('fines')||[];
  const pending = fines.filter(f=>!f.paid);
  
  if(pending.length===0) return alert('No pending fines');
  
  let text = `Pending Fines (${pending.length}):\n\n`;
  let total = 0;
  pending.forEach(f=>{
    text += `Member: ${f.memberId}\nAmount: Rs.${f.amount}\n\n`;
    total += f.amount;
  });
  text += `Total: Rs.${total}`;
  alert(text);
}

/* common UI */
function showCurrentUser(){
  const user = DB.get('currentUser');
  if(!user) return;
  const el = document.getElementById('currentUserName');
  if(el) el.innerText = user.name + ' ('+user.role+')';
}
document.addEventListener('DOMContentLoaded', ()=>{ initApp(); showCurrentUser(); });
