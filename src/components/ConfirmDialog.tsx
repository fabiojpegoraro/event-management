import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

interface ConfirmDialogProps {
  openConfirmDialog: boolean;
  handleCancel: (status: boolean) => void;
  handleConfirm: () => void;
  dialogTitle: string;
  dialogContentText: string;
}

const ConfirmDialog = ({
  openConfirmDialog,
  handleCancel,
  handleConfirm,
  dialogTitle,
  dialogContentText,
}: ConfirmDialogProps) => {
  return (
    <Dialog open={openConfirmDialog} onClose={() => handleCancel(false)}>
      <DialogTitle>{dialogTitle}</DialogTitle>
      <DialogContent>
        <DialogContentText>{dialogContentText}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button
          color="primary"
          variant="outlined"
          onClick={() => handleCancel(false)}
          data-testid="cancel-dialog-button"
        >
          Cancel
        </Button>
        <Button
          color="secondary"
          variant="contained"
          onClick={handleConfirm}
          autoFocus
          data-testid="confirm-dialog-button"
        >
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
