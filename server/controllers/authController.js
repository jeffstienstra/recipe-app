const { SignJWT } = require('jose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

exports.login = async (req, res) => {
console.log('login route hit...');
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'Email not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

        const token = await new SignJWT({ id: user._id.toString(), isAdmin: user.isAdmin })
            .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
            .setIssuedAt()
            .setExpirationTime('168h')
            .sign(Buffer.from(process.env.JWT_SECRET));
        res.json({ token });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
};
