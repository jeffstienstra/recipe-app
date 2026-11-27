const { jwtVerify } = require('jose');

exports.protect = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'No token, authorization denied' });

    try {
        const { payload } = await jwtVerify(token, Buffer.from(process.env.JWT_SECRET), {
            algorithms: ['HS256', 'HS384', 'HS512'],
        });
        req.user = payload;
        next();
    } catch (err) {
        res.status(401).json({ message: 'Token is not valid' });
    }
};

exports.adminOnly = (req, res, next) => {
    if (!req.user.isAdmin) return res.status(403).json({ message: 'Access denied' });
    next();
};
