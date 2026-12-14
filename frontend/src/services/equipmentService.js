import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

export const equipmentService = {
  getEquipment: async (filters = {}) => {
    try {
      const response = await api.get('/equipment', {
        params: filters,
      });
      try{await AsyncStorage.setItem('equipment-cache:'+JSON.stringify(filters),JSON.stringify({...response,cached_at:new Date().toISOString()}));}catch{}
      return response;
    } catch (error) {
      if(!error.response){try{const saved=await AsyncStorage.getItem('equipment-cache:'+JSON.stringify(filters));if(saved){const cached=JSON.parse(saved);if(Date.now()-Date.parse(cached.cached_at)<7*86400000)return {...cached,offline:true};await AsyncStorage.removeItem('equipment-cache:'+JSON.stringify(filters));}}catch{}}
      throw error;
    }
  },

  getEquipmentById: async (id) => {
    try {
      const response = await api.get(`/equipment/${id}`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  createEquipment: async (equipmentData) => {
    try {
      const response = await api.post('/equipment', equipmentData);
      return response;
    } catch (error) {
      throw error;
    }
  },

  updateEquipment: async (id, equipmentData) => {
    try {
      const response = await api.put(`/equipment/${id}`, equipmentData);
      return response;
    } catch (error) {
      throw error;
    }
  },

  deleteEquipment: async (id) => {
    try {
      const response = await api.delete(`/equipment/${id}`);
      return response;
    } catch (error) {
      throw error;
    }
  },
};

export default equipmentService;