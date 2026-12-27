import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../../models/user/index.js";
import { assert, publicUser } from "../../utils/errors.js";
import { makeOtp, hashOtp } from "../../utils/otp.js";

export function authService({ config, email, clock = () => new Date() }) {
  const token = (user) =>
    jwt.sign({ version: user.tokenVersion || 0 }, config.jwtSecret, {
      subject: user.id,
      algorithm: "HS256",
      issuer: "basit-marketplace",
      audience: "marketplace-client",
      expiresIn: "1d",
    });
  return {
    async signup({ name, email: address, password }) {
      const code = makeOtp();
      const now = clock(); // new Date()
      const user = await User.create({
        name,
        email: address,
        password: await bcrypt.hash(password, 12),
        otpHash: hashOtp(address, code, config.otpSecret),
        otpExpires: new Date(+now + 600000),
        otpSent: now,
      });
      await email.send(address, code);
      return publicUser(user);
    },
    async resend({ email: address }) {
      const now = clock();
      const code = makeOtp();
      const user = await User.findOneAndUpdate(
        {
          email: address,
          verified: false,
          active: true,
          otpSent: { $lte: new Date(+now - 60000) },
        },
        {
          $set: {
            otpHash: hashOtp(address, code, config.otpSecret),
            otpExpires: new Date(+now + 600000),
            otpSent: now,
            otpAttempts: 0,
          },
        },
        { new: true },
      );
      assert(user, 429, "Cannot resend yet; wait 60 seconds or check account");
      await email.send(address, code);
      return { message: "Code sent" };
    },
    async verify({ email: address, code }) {
      const now = clock();
      const user = await User.findOneAndUpdate(
        {
          email: address,
          verified: false,
          active: true,
          otpExpires: { $gt: now },
          otpAttempts: { $lt: 5 },
          otpHash: hashOtp(address, code, config.otpSecret),
        },
        { $set: { verified: true }, $unset: { otpHash: 1, otpExpires: 1 } },
        { new: true },
      );
      if (!user) {
        await User.updateOne(
          {
            email: address,
            verified: false,
            otpExpires: { $gt: now },
            otpAttempts: { $lt: 5 },
          },
          { $inc: { otpAttempts: 1 } },
        );
        assert(false, 400, "Invalid, expired or already used code");
      }
      return { user: publicUser(user) };
    },
    async forgot({ email: address }) {
      const now = clock(), code = makeOtp();
      const user = await User.findOneAndUpdate({
        email: address, active: true, verified: true,
        $or: [{ resetSent: { $exists: false } }, { resetSent: { $lte: new Date(+now - 60000) } }]
      }, { $set: { resetHash: hashOtp("reset:" + address, code, config.otpSecret), resetExpires: new Date(+now + 600000), resetSent: now, resetAttempts: 0 } });
      if (user) await email.send(address, code, "reset");
      return { message: "If the account can receive a reset code, one will be sent." };
    },
    async reset({ email: address, code, password }) {
      const now = clock();
      const hash = await bcrypt.hash(password, 12);
      const user = await User.findOneAndUpdate({
        email: address, active: true, verified: true, resetExpires: { $gt: now }, resetAttempts: { $lt: 5 },
        resetHash: hashOtp("reset:" + address, code, config.otpSecret)
      }, { $set: { password: hash }, $unset: { resetHash: 1, resetExpires: 1 }, $inc: { tokenVersion: 1 } });
      if (!user) {
        await User.updateOne({ email: address, resetExpires: { $gt: now }, resetAttempts: { $lt: 5 } }, { $inc: { resetAttempts: 1 } });
        assert(false, 400, "Invalid or expired reset code");
      }
      return { changed: true };
    },
    async login({ email: address, password }) {
      const user = await User.findOne({ email: address }).select("+password");
      assert(
        user && (await bcrypt.compare(password, user.password)),
        401,
        "Invalid credentials",
      );
      assert(
        user.active && user.verified,
        403,
        "Account must be active and verified",
      );
      return { token: token(user), user: publicUser(user) };
    },
  };
}
