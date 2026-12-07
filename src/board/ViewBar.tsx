import { useState, type ReactNode } from 'react';
import TuneIcon from '@mui/icons-material/Tune';
import { Paper, ToggleButton, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';

export type ViewOption = {
  key: string;
  label: string;
  help: string;
  icon: ReactNode;
  on: boolean;
  onToggle(): void;
};

interface Props {
  /** Name of the bar for assistive technology, and of the button that unfolds it on a narrow screen. */
  label: string;
  options: ViewOption[];
}

/**
 * What the map shows, as a bar of icon toggles over its upper left corner (workspace spec 114). Each button stays
 * pressed while its option is on; its tooltip names it and says what it shows. On a narrow screen the bar folds into
 * one button that unfolds it downwards.
 */
const ViewBar = ({ label, options }: Props) => {
  const theme = useTheme();
  const narrow = useMediaQuery(theme.breakpoints.down('md'));
  const [open, setOpen] = useState(false);
  const shown = !narrow || open;

  return (
    <Paper
      component="section"
      elevation={4}
      aria-label={label}
      sx={{
        display: 'flex',
        flexDirection: narrow ? 'column' : 'row',
        gap: 0.25,
        p: 0.25,
        pointerEvents: 'auto',
      }}
    >
      {narrow && (
        <Tooltip title={label} placement="right">
          <ToggleButton
            value="view"
            size="small"
            selected={open}
            aria-label={label}
            aria-expanded={open}
            onChange={() => setOpen((current) => !current)}
            sx={{ border: 0, minWidth: 40, minHeight: 40 }}
          >
            <TuneIcon fontSize="small" />
          </ToggleButton>
        </Tooltip>
      )}
      {shown &&
        options.map((option) => (
          <Tooltip
            key={option.key}
            placement={narrow ? 'right' : 'bottom'}
            title={
              <>
                <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>
                  {option.label}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block' }}>
                  {option.help}
                </Typography>
              </>
            }
          >
            <ToggleButton
              value={option.key}
              size="small"
              selected={option.on}
              aria-label={option.label}
              onChange={option.onToggle}
              sx={{
                border: 0,
                minWidth: 40,
                minHeight: 40,
                color: 'text.disabled',
                '&.Mui-selected': { color: 'primary.main' },
              }}
            >
              {option.icon}
            </ToggleButton>
          </Tooltip>
        ))}
    </Paper>
  );
};

export default ViewBar;
