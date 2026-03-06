// server/utils/pdfGenerator.js
// Generate participant list PDFs using PDFKit

const PDFDocument = require('pdfkit');
const path = require('path');

// ── Generate Participant List PDF ─────────────────────────
exports.generateParticipantPDF = (event, registrations, res) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  // Stream directly to response
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition',
    `attachment; filename="participants_${event.id}_${Date.now()}.pdf"`);
  doc.pipe(res);

  const pageWidth = doc.page.width - 100; // margins

  // ── Header ──────────────────────────────────────────────
  doc.rect(0, 0, doc.page.width, 120).fill('#1a237e');
  doc.fillColor('#ffffff')
     .fontSize(24).font('Helvetica-Bold')
     .text('🎓 EduEvents India', 50, 30, { align: 'center' });
  doc.fontSize(14)
     .text('Participant List', 50, 62, { align: 'center' });
  doc.fontSize(10).fillColor('#90caf9')
     .text(`Generated: ${new Date().toLocaleString('en-IN')}`, 50, 88, { align: 'center' });

  // ── Event Info Card ──────────────────────────────────────
  doc.rect(50, 135, pageWidth, 100).fill('#e3f2fd').stroke('#1565c0');
  doc.fillColor('#1a237e').fontSize(16).font('Helvetica-Bold')
     .text(event.title, 65, 148);

  doc.fontSize(10).font('Helvetica').fillColor('#333');
  const infoY = 172;
  const col1 = 65, col2 = 300;
  doc.text(`📍 ${event.city}, ${event.venue}`, col1, infoY);
  doc.text(`📅 ${event.start_date}  →  ${event.end_date}`, col2, infoY);
  doc.text(`🏷️ ${event.category}  •  ${event.event_level}`, col1, infoY + 16);
  doc.text(`👥 Registered: ${registrations.length} / ${event.max_capacity}`, col2, infoY + 16);
  doc.text(`💰 Fee: ${event.reg_fee == 0 ? 'FREE' : '₹' + event.reg_fee}`, col1, infoY + 32);
  doc.text(`💎 Prize Pool: ₹${event.prize_pool?.toLocaleString('en-IN') || '0'}`, col2, infoY + 32);

  // ── Summary stats ─────────────────────────────────────
  let y = 250;
  doc.rect(50, y, pageWidth / 3 - 10, 55).fill('#e8f5e9').stroke('#4caf50');
  doc.fillColor('#1b5e20').fontSize(20).font('Helvetica-Bold')
     .text(registrations.length, 55, y + 8, { width: pageWidth / 3 - 20, align: 'center' });
  doc.fontSize(9).font('Helvetica').fillColor('#388e3c')
     .text('Total Participants', 55, y + 32, { width: pageWidth / 3 - 20, align: 'center' });

  const paid = registrations.filter(r => r.payment_status === 'paid');
  doc.rect(50 + pageWidth / 3, y, pageWidth / 3 - 10, 55).fill('#fff3e0').stroke('#ff9800');
  doc.fillColor('#e65100').fontSize(20).font('Helvetica-Bold')
     .text(paid.length, 50 + pageWidth / 3 + 5, y + 8, { width: pageWidth / 3 - 20, align: 'center' });
  doc.fontSize(9).font('Helvetica').fillColor('#f57c00')
     .text('Paid Registrations', 50 + pageWidth / 3 + 5, y + 32, { width: pageWidth / 3 - 20, align: 'center' });

  const totalRev = paid.reduce((s, r) => s + parseFloat(r.total_paid || 0), 0);
  doc.rect(50 + 2 * pageWidth / 3, y, pageWidth / 3, 55).fill('#fce4ec').stroke('#e91e63');
  doc.fillColor('#880e4f').fontSize(16).font('Helvetica-Bold')
     .text(`₹${totalRev.toLocaleString('en-IN')}`, 50 + 2 * pageWidth / 3 + 5, y + 10, { width: pageWidth / 3 - 10, align: 'center' });
  doc.fontSize(9).font('Helvetica').fillColor('#c2185b')
     .text('Total Revenue', 50 + 2 * pageWidth / 3 + 5, y + 32, { width: pageWidth / 3 - 10, align: 'center' });

  // ── Table ─────────────────────────────────────────────
  y = 320;
  const cols = [
    { label: '#',         width: 30 },
    { label: 'Booking ID',width: 80 },
    { label: 'Name',      width: 110 },
    { label: 'College',   width: 120 },
    { label: 'Branch/Year',width: 80 },
    { label: 'Category',  width: 65 },
    { label: 'Paid',      width: 65 }
  ];

  // Table header
  doc.rect(50, y, pageWidth, 22).fill('#1a237e');
  doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
  let xPos = 55;
  for (const col of cols) {
    doc.text(col.label, xPos, y + 7, { width: col.width - 4, align: 'left' });
    xPos += col.width;
  }

  y += 22;
  registrations.forEach((reg, idx) => {
    if (y > doc.page.height - 80) {
      doc.addPage();
      y = 50;
    }

    const bg = idx % 2 === 0 ? '#ffffff' : '#f8f9ff';
    doc.rect(50, y, pageWidth, 18).fill(bg).stroke('#e0e0e0');

    doc.fillColor('#212121').fontSize(8).font('Helvetica');
    xPos = 55;
    const cells = [
      String(idx + 1),
      reg.booking_id || '',
      reg.student_name || '',
      (reg.student_college || '').substring(0, 22),
      `${reg.student_branch || ''} / Y${reg.student_year || ''}`,
      reg.category || '',
      reg.total_paid > 0 ? `₹${reg.total_paid}` : 'Free'
    ];

    for (let i = 0; i < cols.length; i++) {
      doc.text(cells[i], xPos, y + 5, { width: cols[i].width - 4 });
      xPos += cols[i].width;
    }
    y += 18;
  });

  // ── Footer ───────────────────────────────────────────
  y += 10;
  doc.rect(50, y, pageWidth, 1).fill('#e0e0e0');
  doc.fillColor('#9e9e9e').fontSize(9)
     .text(`EduEvents India  •  ${new Date().toLocaleDateString('en-IN')}  •  Confidential`, 50, y + 8, { align: 'center', width: pageWidth });

  doc.end();
};

// ── Generate Winner Certificate ───────────────────────────
exports.generateCertificate = (data, res) => {
  const doc = new PDFDocument({ margin: 60, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="certificate_${data.bookingId}.pdf"`);
  doc.pipe(res);

  const W = doc.page.width, H = doc.page.height;

  // Background gradient border
  doc.rect(0, 0, W, H).fill('#fdfcf7');
  doc.rect(20, 20, W - 40, H - 40).stroke('#d4af37').lineWidth(3);
  doc.rect(25, 25, W - 50, H - 50).stroke('#1a237e').lineWidth(1);

  // Decorative corners
  const corners = [[40,40],[W-40,40],[40,H-40],[W-40,H-40]];
  corners.forEach(([cx, cy]) => {
    doc.circle(cx, cy, 8).fill('#d4af37');
  });

  // Header
  doc.fillColor('#1a237e').fontSize(11).font('Helvetica')
     .text('🎓 EDUEVENTS INDIA', 0, 70, { align: 'center', width: W });

  doc.fillColor('#d4af37').fontSize(36).font('Helvetica-Bold')
     .text('Certificate of Achievement', 0, 95, { align: 'center', width: W });

  doc.fillColor('#555').fontSize(14).font('Helvetica')
     .text('This is to certify that', 0, 155, { align: 'center', width: W });

  doc.fillColor('#1a237e').fontSize(30).font('Helvetica-Bold')
     .text(data.studentName, 0, 178, { align: 'center', width: W });

  doc.fillColor('#555').fontSize(14).font('Helvetica')
     .text(`from ${data.collegeName}`, 0, 218, { align: 'center', width: W })
     .text('has successfully participated and achieved', 0, 240, { align: 'center', width: W });

  const medals = { 1: '🥇 1st Place', 2: '🥈 2nd Place', 3: '🥉 3rd Place' };
  doc.fillColor('#c00').fontSize(22).font('Helvetica-Bold')
     .text(medals[data.rank] || `Rank #${data.rank}`, 0, 265, { align: 'center', width: W });

  doc.fillColor('#333').fontSize(14).font('Helvetica')
     .text(`in ${data.eventTitle}`, 0, 300, { align: 'center', width: W })
     .text(`Prize: ${data.prize}`, 0, 322, { align: 'center', width: W });

  // Date and signature lines
  doc.moveTo(150, 380).lineTo(350, 380).stroke('#333');
  doc.moveTo(W - 350, 380).lineTo(W - 150, 380).stroke('#333');
  doc.fillColor('#666').fontSize(10)
     .text(new Date().toLocaleDateString('en-IN'), 150, 385, { width: 200, align: 'center' })
     .text('Event Director', W - 350, 385, { width: 200, align: 'center' });

  doc.fillColor('#999').fontSize(9)
     .text(`Verification: ${data.bookingId}  •  EduEvents India`, 0, H - 50, { align: 'center', width: W });

  doc.end();
};
