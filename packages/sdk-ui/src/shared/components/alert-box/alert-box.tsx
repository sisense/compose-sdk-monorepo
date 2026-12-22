import styles from './alert-box.module.scss';

interface Props {
  alerts?: string[];
}

/**
 * Box listing alert messages, one per line, with duplicates removed.
 *
 * @param props - The `alerts` to display; defaults to none.
 * @returns The alert box element.
 */
export const AlertBox = (props: Props) => {
  const { alerts = [] } = props;
  return (
    <div className={styles.alert_box}>
      <div className={styles.content}>
        {
          // prevents alert duplication
          [...new Set(alerts)].map((alert, i) => (
            <div className={styles.alert} key={`alert-${i}`}>
              {alert}
            </div>
          ))
        }
      </div>
    </div>
  );
};

export default AlertBox;
