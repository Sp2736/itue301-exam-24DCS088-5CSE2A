/**
 * FormModal — Reusable modal wrapper for create/edit forms
 * Owner: A03 | Used by: AdminUsersPage, AdminDoctorsPage
 */
import { Modal } from '../ui';

export default function FormModal({ open, title, onClose, children }) {
  return <Modal open={open} title={title} onClose={onClose}>{children}</Modal>;
}
