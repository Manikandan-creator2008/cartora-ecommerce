import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { isValidObjectId, validateAddressInput } from '../utils/validators.js';

const router = express.Router();

router.use(requireAuth, requireRole('Customer'));

function formatAddress(addr) {
  return {
    id: addr._id.toString(),
    recipientName: addr.recipientName,
    mobile: addr.mobile,
    line1: addr.line1,
    line2: addr.line2 || '',
    city: addr.city,
    state: addr.state,
    pinCode: addr.pinCode,
    label: addr.label || 'Home',
    isDefault: Boolean(addr.isDefault),
  };
}

router.get('/', (req, res) => {
  return sendSuccess(res, {
    message: 'Addresses retrieved.',
    data: { addresses: req.user.addresses.map(formatAddress) },
  });
});

router.post('/', async (req, res, next) => {
  try {
    if (req.user.addresses.length >= 5) {
      return sendError(res, {
        statusCode: 400,
        message: 'You can save up to 5 delivery addresses.',
        code: 'ADDRESS_LIMIT_REACHED',
      });
    }

    const { errors, data } = validateAddressInput(req.body);
    if (errors.length > 0) {
      return sendError(res, { statusCode: 400, message: errors[0].message, code: 'VALIDATION_ERROR', details: errors });
    }

    const shouldBeDefault = req.user.addresses.length === 0 || data.isDefault;
    if (shouldBeDefault) {
      req.user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }

    req.user.addresses.push({ ...data, isDefault: shouldBeDefault });
    await req.user.save();

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Address saved.',
      data: { addresses: req.user.addresses.map(formatAddress) },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:addressId', async (req, res, next) => {
  try {
    const { addressId } = req.params;
    if (!isValidObjectId(addressId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid address identifier.', code: 'INVALID_ID' });
    }
    const addr = req.user.addresses.id(addressId);
    if (!addr) {
      return sendError(res, { statusCode: 404, message: 'Address not found.', code: 'NOT_FOUND' });
    }

    const { errors, data } = validateAddressInput({ ...addr.toObject(), ...req.body });
    if (errors.length > 0) {
      return sendError(res, { statusCode: 400, message: errors[0].message, code: 'VALIDATION_ERROR', details: errors });
    }

    if (data.isDefault) {
      req.user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }

    Object.assign(addr, data);
    // Guarantee one default address always exists.
    if (!req.user.addresses.some((a) => a.isDefault)) {
      req.user.addresses[0].isDefault = true;
    }
    await req.user.save();

    return sendSuccess(res, {
      message: 'Address updated.',
      data: { addresses: req.user.addresses.map(formatAddress) },
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:addressId', async (req, res, next) => {
  try {
    const { addressId } = req.params;
    if (!isValidObjectId(addressId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid address identifier.', code: 'INVALID_ID' });
    }
    const addr = req.user.addresses.id(addressId);
    if (!addr) {
      return sendError(res, { statusCode: 404, message: 'Address not found.', code: 'NOT_FOUND' });
    }
    const wasDefault = addr.isDefault;
    addr.deleteOne();
    if (wasDefault && req.user.addresses.length > 0) {
      req.user.addresses[0].isDefault = true;
    }
    await req.user.save();

    return sendSuccess(res, {
      message: 'Address deleted.',
      data: { addresses: req.user.addresses.map(formatAddress) },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
