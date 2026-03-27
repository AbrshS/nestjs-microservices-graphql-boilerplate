export const RMQ_MAIN_EXCHANGE = 'app.events';

export const RMQ_QUEUES = {
  NOTIFICATIONS: 'notifications_queue',
  AUDIT: 'audit_queue',
};

export const HRMS_EVENTS = {
  NOTIFICATION: {
    SEND: 'notification.send',
  },
  AUTH: {
    TENANT_PROVISIONED: 'auth.tenant_provisioned',
  },
};
