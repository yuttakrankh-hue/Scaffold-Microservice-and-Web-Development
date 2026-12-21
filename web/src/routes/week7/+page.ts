import type { PageLoad } from './$types';
import { isResourceList } from '../../lib/week7/resource';

export const load: PageLoad = async ({ fetch }) => {
  try {
    const response = await fetch('/week7/resources.json');

    if (!response.ok) {
      return {
        state: 'http-error',
        resources: [],
        message: 'HTTP ' + response.status
      };
    }

    const payload: unknown = await response.json();

    if (!isResourceList(payload)) {
      return {
        state: 'invalid-data',
        resources: [],
        message: 'ข้อมูลตัวอย่างไม่ตรงรูปแบบ'
      };
    }

    return {
      state: payload.length === 0 ? 'empty' : 'ready',
      resources: payload,
      message: ''
    };
  } catch {
    return {
      state: 'network-error',
      resources: [],
      message: 'โหลดข้อมูลตัวอย่างไม่สำเร็จ'
    };
  }
};
