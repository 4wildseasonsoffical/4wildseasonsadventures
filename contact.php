<?php
/**
 * 4 Wild Seasons Adventures — lead handler
 * Sends enquiries to info@4wildseasonsadventures.in
 * Requires: PHP 7.4+ with mail() enabled (standard on cPanel).
 * Optional: set $SMTP_FALLBACK note in README-DEPLOY for SMTP setups.
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$TO      = 'info@4wildseasonsadventures.in';
$SUBJECT = 'New Website Enquiry — 4 Wild Seasons Adventures';

function out($ok, $msg) { echo json_encode(['ok' => $ok, 'msg' => $msg]); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(false, 'Invalid request method.');

// Honeypot: bots fill hidden field
if (!empty($_POST['website'] ?? '')) out(true, 'Thank you! Your message has been received.');

$name    = trim($_POST['name'] ?? '');
$email   = trim($_POST['email'] ?? '');
$phone   = trim($_POST['phone'] ?? '');
$message = trim($_POST['message'] ?? '');

if ($name === '' || mb_strlen($name) > 80)  out(false, 'Please enter your name.');
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) out(false, 'Please enter a valid email address.');
if ($phone === '' || !preg_match('/^[+0-9 ()\-]{7,20}$/', $phone)) out(false, 'Please enter a valid phone number.');
if ($message === '' || mb_strlen($message) > 4000) out(false, 'Please write your message (max 4000 characters).');

// Anti email-header-injection: strip CR/LF from anything used in mail headers
$hdr_name  = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $name);
$hdr_email = str_replace(["\r", "\n", "%0a", "%0d"], '', $email);

// Simple per-IP throttle: max 1 submission per 60 seconds
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$dir = __DIR__ . '/.leads';
if (!is_dir($dir)) { @mkdir($dir, 0700); }
$throttle = $dir . '/t-' . hash('sha256', $ip) . '.t';
if (is_file($throttle) && time() - (int)filemtime($throttle) < 60) {
    out(false, 'You just sent a message — please wait a minute before sending another.');
}
@touch($throttle);

$when   = date('d M Y, h:i A');
$agent  = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 160);

$clean_name = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
$clean_msg  = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');

$body = "New enquiry from the 4WSA website\n\n"
      . "Name:    {$clean_name}\n"
      . "Email:   {$email}\n"
      . "Phone:   {$phone}\n"
      . "Sent:    {$when}\n"
      . "IP:      {$ip}\n\n"
      . "Message:\n{$clean_msg}\n";

$headers = "From: 4WSA Website <no-reply@4wildseasonsadventures.in>\r\n"
         . "Reply-To: {$hdr_name} <{$hdr_email}>\r\n"
         . "X-Mailer: PHP/" . phpversion() . "\r\n"
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8\r\n";

// 1) Send email
$sent = @mail($TO, $SUBJECT, $body, $headers);

// 2) Backup lead to CSV (rotates monthly; directory is blocked in .htaccess)
$csv_name  = preg_match('/^[=+\-@\r]/', $name) ? "'" . $name : $name;  // CSV formula-injection guard
$csv_phone = preg_match('/^[=+\-@\r]/', $phone) ? "'" . $phone : $phone;
@file_put_contents("$dir/leads-" . date('Y-m') . ".csv",
    [$when, $csv_name, $email, $csv_phone, str_replace(["\r","\n"], ' ', $message), $ip],
    FILE_APPEND | LOCK_EX);

if ($sent) out(true, 'Thank you, ' . $clean_name . '! Your message has reached our team — we usually reply within a few hours. For instant itineraries, WhatsApp us at +91 80741 54913.');
out(false, 'Your message was saved but the email could not be sent. Please WhatsApp us at +91 80741 54913 — we will get back to you right away.');
